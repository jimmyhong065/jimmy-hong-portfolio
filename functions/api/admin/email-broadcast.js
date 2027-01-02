// functions/api/admin/email-broadcast.js
import { broadcastArticle, emailEnabled } from '../_email.js'
import { requireAdmin } from '../_auth.js'

const CORS = {
  'Access-Control-Allow-Origin': 'https://qa-lens.com',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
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

export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env)
  if (denied) return denied
  if (!emailEnabled(env)) return json({ error: 'Email sending not configured' }, 503)

  let title, excerpt, slug
  try {
    ;({ title, excerpt, slug } = await request.json())
  } catch {
    return json({ error: 'Invalid JSON body' }, 400)
  }
  if (!title || !slug) return json({ error: 'Missing title or slug' }, 400)

  const result = await broadcastArticle(env, { title, excerpt, slug })
  if (result.error) return json(result, 500)
  return json(result)
}
