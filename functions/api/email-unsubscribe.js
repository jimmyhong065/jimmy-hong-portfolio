// functions/api/email-unsubscribe.js
import { isUuid } from './_email.js'

function html(title, message, extra = '') {
  return new Response(
    `<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="robots" content="noindex">
    <title>${title} - QA Lens</title></head>
    <body style="font-family:-apple-system,BlinkMacSystemFont,'PingFang TC','Noto Sans TC',sans-serif;max-width:480px;margin:80px auto;padding:32px;text-align:center;color:#222;">
      <p style="font-size:11px;color:#aaa;margin:0 0 24px;text-transform:uppercase;letter-spacing:.08em;">QA Lens</p>
      <h1 style="font-size:20px;margin:0 0 12px;">${title}</h1>
      <p style="font-size:14px;color:#555;line-height:1.7;margin:0 0 28px;">${message}</p>
      ${extra}
      <a href="/blog" style="font-size:13px;color:#111;">← 回部落格</a>
    </body></html>`,
    { headers: { 'Content-Type': 'text/html;charset=utf-8' } }
  )
}

// GET 只顯示確認頁：信箱的連結掃描器會自動開連結，不能一開就退訂
export async function onRequestGet({ request }) {
  const token = new URL(request.url).searchParams.get('token')
  if (!isUuid(token)) return html('連結無效', '此取消訂閱連結無效。')

  return html('取消訂閱', '確定不再收到 QA Lens 新文章通知？', `
    <form method="POST" action="/api/email-unsubscribe?token=${token}" style="margin:0 0 28px;">
      <button type="submit" style="background:#111;color:#fff;border:none;padding:12px 24px;border-radius:8px;font-size:14px;cursor:pointer;">確定取消訂閱</button>
    </form>
  `)
}

// POST：確認頁按鈕，以及信件用戶端的一鍵退訂（RFC 8058）
export async function onRequestPost({ request, env }) {
  const token = new URL(request.url).searchParams.get('token')
  if (!isUuid(token)) return html('連結無效', '此取消訂閱連結無效。')

  const res = await fetch(
    `${env.SUPABASE_URL}/rest/v1/email_subscribers?token=eq.${token}`,
    {
      method: 'DELETE',
      headers: {
        'apikey': env.SUPABASE_SERVICE_KEY,
        'Authorization': `Bearer ${env.SUPABASE_SERVICE_KEY}`,
      },
    }
  )
  if (!res.ok) return html('發生錯誤', '取消訂閱失敗，請稍後再試。')

  return html('已取消訂閱', '你已取消訂閱，不會再收到新文章通知。')
}
