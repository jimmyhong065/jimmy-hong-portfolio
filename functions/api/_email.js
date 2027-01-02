// functions/api/_email.js — Resend 寄信與信件範本
import { stripMarkdown, chunkArray, escapeHtml } from './_utils.js'

const RESEND_API = 'https://api.resend.com'
const BATCH_SIZE = 100 // Resend batch 上限
const SITE_URL = 'https://qa-lens.com'
const DEFAULT_FROM = 'QA Lens <newsletter@qa-lens.com>'
const fromAddress = env => (env.RESEND_FROM || '').trim() || DEFAULT_FROM
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const isUuid = value => typeof value === 'string' && UUID_RE.test(value)

export const emailEnabled = env => Boolean(env.RESEND_API_KEY)

function resendHeaders(env) {
  return {
    Authorization: `Bearer ${env.RESEND_API_KEY}`,
    'Content-Type': 'application/json',
  }
}

function unsubscribeUrl(env, token) {
  return `${SITE_URL}/api/email-unsubscribe?token=${token}`
}

// RFC 8058 一鍵退訂：Gmail / Yahoo 對大量寄件要求
function unsubscribeHeaders(env, token) {
  return {
    'List-Unsubscribe': `<${unsubscribeUrl(env, token)}>`,
    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
  }
}

export async function sendEmail(env, message) {
  const res = await fetch(`${RESEND_API}/emails`, {
    method: 'POST',
    headers: resendHeaders(env),
    body: JSON.stringify({ from: fromAddress(env), ...message }),
  })
  return res.ok
}

// 回傳 { sent, failed }；一批失敗不影響其他批
export async function sendBatch(env, messages) {
  const from = fromAddress(env)
  let sent = 0
  let failed = 0
  for (const chunk of chunkArray(messages, BATCH_SIZE)) {
    const res = await fetch(`${RESEND_API}/emails/batch`, {
      method: 'POST',
      headers: resendHeaders(env),
      body: JSON.stringify(chunk.map(m => ({ from, ...m }))),
    })
    if (res.ok) sent += chunk.length
    else failed += chunk.length
  }
  return { sent, failed }
}

function layout(label, body, footer = '') {
  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'PingFang TC','Noto Sans TC',sans-serif;max-width:480px;margin:0 auto;padding:40px 32px;color:#222;">
      <p style="font-size:11px;color:#aaa;margin:0 0 24px;text-transform:uppercase;letter-spacing:.08em;">QA Lens — ${label}</p>
      ${body}
      ${footer}
    </div>
  `
}

function button(href, text) {
  return `<a href="${href}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-size:14px;">${text}</a>`
}

export function confirmEmail(env, { email, token }) {
  const confirmUrl = `${SITE_URL}/api/email-confirm?token=${token}`
  return {
    to: [email],
    subject: '請確認訂閱 QA Lens',
    html: layout('訂閱確認', `
      <h1 style="font-size:18px;font-weight:700;margin:0 0 12px;">再一步就完成訂閱</h1>
      <p style="font-size:14px;color:#555;line-height:1.7;margin:0 0 28px;">
        點下方按鈕確認這個 Email 是你的。確認後，QA Lens 有新文章時會寄信通知你。
      </p>
      ${button(confirmUrl, '確認訂閱')}
      <p style="font-size:11px;color:#bbb;margin:32px 0 0;">
        如果你沒有訂閱，忽略這封信即可，不會再收到任何通知。
      </p>
    `),
    text: `點這個連結確認訂閱 QA Lens：${confirmUrl}\n\n如果你沒有訂閱，忽略這封信即可。`,
  }
}

export function articleEmail(env, { email, token }, { title, excerpt, slug }) {
  const articleUrl = `${SITE_URL}/blog/${encodeURIComponent(slug)}`
  const cleanExcerpt = stripMarkdown(excerpt)
  const unsubUrl = unsubscribeUrl(env, token)
  return {
    to: [email],
    subject: title,
    headers: unsubscribeHeaders(env, token),
    html: layout('新文章', `
      <h1 style="font-size:20px;font-weight:700;line-height:1.3;margin:0 0 12px;">${escapeHtml(title)}</h1>
      ${cleanExcerpt ? `<p style="font-size:14px;color:#555;line-height:1.7;margin:0 0 24px;">${escapeHtml(cleanExcerpt)}</p>` : ''}
      ${button(articleUrl, '閱讀文章')}
    `, `
      <hr style="margin:32px 0;border:none;border-top:1px solid #eee;">
      <p style="font-size:11px;color:#bbb;margin:0;">
        你收到這封信，是因為訂閱了 QA Lens 新文章通知。
        <a href="${unsubUrl}" style="color:#bbb;">取消訂閱</a>
      </p>
    `),
    text: `${title}\n\n${cleanExcerpt ? `${cleanExcerpt}\n\n` : ''}閱讀文章：${articleUrl}\n\n取消訂閱：${unsubUrl}`,
  }
}

export async function fetchConfirmedSubscribers(env) {
  const res = await fetch(
    `${env.SUPABASE_URL}/rest/v1/email_subscribers?confirmed=eq.true&select=email,token`,
    {
      headers: {
        apikey: env.SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${env.SUPABASE_SERVICE_KEY}`,
      },
    }
  )
  if (!res.ok) return null
  const rows = await res.json()
  return Array.isArray(rows) ? rows : null
}

// 新文章通知：email-send 與 admin/email-broadcast 共用
export async function broadcastArticle(env, post) {
  const subscribers = await fetchConfirmedSubscribers(env)
  if (!subscribers) return { error: 'Failed to fetch subscribers' }
  if (subscribers.length === 0) return { sent: 0, failed: 0 }
  return sendBatch(env, subscribers.map(s => articleEmail(env, s, post)))
}
