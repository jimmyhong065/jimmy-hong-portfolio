// functions/api/email-subscribe.js
import { confirmEmail, emailEnabled, sendEmail } from './_email.js'
const CORS = {
  'Access-Control-Allow-Origin': 'https://qa-lens.com',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS })
}

const RESEND_COOLDOWN_MS = 10 * 60 * 1000 // 同一信箱 10 分鐘內不重寄確認信，避免被拿來灌別人信箱

export async function onRequestPost({ request, env }) {
  if (!emailEnabled(env)) return json({ error: 'Subscription temporarily unavailable' }, 503)

  let email, website
  try {
    ;({ email, website } = await request.json())
  } catch {
    return json({ error: 'Invalid JSON body' }, 400)
  }
  // honeypot：真人看不到這欄，機器人會填；假裝成功，不寄信
  if (website) return json({ status: 'pending' })
  email = typeof email === 'string' ? email.trim().toLowerCase() : ''
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'Invalid email' }, 400)
  }

  const headers = {
    'apikey': env.SUPABASE_SERVICE_KEY,
    'Authorization': `Bearer ${env.SUPABASE_SERVICE_KEY}`,
    'Content-Type': 'application/json',
  }

  const checkRes = await fetch(
    `${env.SUPABASE_URL}/rest/v1/email_subscribers?email=eq.${encodeURIComponent(email)}&select=email,token,confirmed,updated_at`,
    { headers }
  )
  if (!checkRes.ok) return json({ error: 'Subscription failed' }, 500)
  const [existing] = await checkRes.json()
  // 已訂閱也回 pending，不讓外人查出某信箱有沒有訂閱
  if (existing?.confirmed) return json({ status: 'pending' })
  if (existing && Date.now() - new Date(existing.updated_at).getTime() < RESEND_COOLDOWN_MS) {
    return json({ status: 'pending' })
  }

  let subscriber = existing
  if (existing) {
    // 觸發 updated_at，重新計算冷卻時間
    await fetch(`${env.SUPABASE_URL}/rest/v1/email_subscribers?email=eq.${encodeURIComponent(email)}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ confirmed: false }),
    })
  } else {
    const insertRes = await fetch(`${env.SUPABASE_URL}/rest/v1/email_subscribers`, {
      method: 'POST',
      headers: { ...headers, 'Prefer': 'return=representation' },
      body: JSON.stringify({ email, confirmed: false }),
    })
    if (!insertRes.ok) return json({ error: 'Subscription failed' }, 500)
    ;[subscriber] = await insertRes.json()
  }

  const ok = await sendEmail(env, confirmEmail(env, subscriber))
  if (!ok) return json({ error: 'Failed to send confirmation email' }, 502)

  return json({ status: 'pending' })
}
