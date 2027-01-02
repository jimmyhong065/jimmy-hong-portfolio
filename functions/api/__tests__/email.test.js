import { afterEach, describe, expect, it, vi } from 'vitest'
import { articleEmail, sendBatch } from '../_email'
import { onRequestPost as subscribe } from '../email-subscribe'
import { onRequestGet as unsubGet, onRequestPost as unsubPost } from '../email-unsubscribe'

const env = {
  SUPABASE_URL: 'https://project.supabase.co',
  SUPABASE_SERVICE_KEY: 'service-key',
  RESEND_API_KEY: 're_test',
}
const TOKEN = '123e4567-e89b-42d3-a456-426614174000'

function subscribeReq(body) {
  return new Request('https://qa-lens.com/api/email-subscribe', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

function mockFetch(routes) {
  const calls = []
  vi.stubGlobal('fetch', vi.fn(async (url, init = {}) => {
    calls.push({ url: String(url), init })
    for (const [match, respond] of routes) {
      if (String(url).includes(match) && (!respond.method || respond.method === (init.method ?? 'GET'))) {
        return new Response(JSON.stringify(respond.body ?? {}), { status: respond.status ?? 200 })
      }
    }
    return new Response('{}', { status: 200 })
  }))
  return calls
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('email-subscribe', () => {
  it('returns 503 when Resend is not configured', async () => {
    const res = await subscribe({ request: subscribeReq({ email: 'a@b.co' }), env: { ...env, RESEND_API_KEY: '' } })
    expect(res.status).toBe(503)
  })

  it('rejects invalid email', async () => {
    mockFetch([])
    const res = await subscribe({ request: subscribeReq({ email: 'nope' }), env })
    expect(res.status).toBe(400)
  })

  it('honeypot: pretends success without touching DB or Resend', async () => {
    const calls = mockFetch([])
    const res = await subscribe({ request: subscribeReq({ email: 'a@b.co', website: 'spam' }), env })
    expect(await res.json()).toEqual({ status: 'pending' })
    expect(calls).toHaveLength(0)
  })

  it('new email: inserts unconfirmed row and sends confirmation mail', async () => {
    const calls = mockFetch([
      ['email_subscribers?email=eq.', { method: 'GET', body: [] }],
      ['rest/v1/email_subscribers', { method: 'POST', body: [{ email: 'a@b.co', token: TOKEN }] }],
    ])
    const res = await subscribe({ request: subscribeReq({ email: ' A@B.co ' }), env })
    expect(await res.json()).toEqual({ status: 'pending' })
    const insert = calls.find(c => c.url.endsWith('/email_subscribers') && c.init.method === 'POST')
    expect(JSON.parse(insert.init.body)).toEqual({ email: 'a@b.co', confirmed: false })
    const mail = calls.find(c => c.url === 'https://api.resend.com/emails')
    expect(mail.init.headers.Authorization).toBe('Bearer re_test')
    expect(mail.init.body).toContain(`https://qa-lens.com/api/email-confirm?token=${TOKEN}`)
    expect(mail.init.body).not.toContain('undefined')
  })

  it('already confirmed: same response as new, no mail (no enumeration)', async () => {
    const calls = mockFetch([
      ['email_subscribers?email=eq.', { method: 'GET', body: [{ confirmed: true, token: TOKEN }] }],
    ])
    const res = await subscribe({ request: subscribeReq({ email: 'a@b.co' }), env })
    expect(await res.json()).toEqual({ status: 'pending' })
    expect(calls.some(c => c.url.includes('resend.com'))).toBe(false)
  })

  it('pending within cooldown: does not resend', async () => {
    const calls = mockFetch([
      ['email_subscribers?email=eq.', { method: 'GET', body: [{ confirmed: false, token: TOKEN, updated_at: new Date().toISOString() }] }],
    ])
    await subscribe({ request: subscribeReq({ email: 'a@b.co' }), env })
    expect(calls.some(c => c.url.includes('resend.com'))).toBe(false)
  })

  it('returns 502 when Resend fails', async () => {
    mockFetch([
      ['email_subscribers?email=eq.', { method: 'GET', body: [] }],
      ['rest/v1/email_subscribers', { method: 'POST', body: [{ email: 'a@b.co', token: TOKEN }] }],
      ['api.resend.com', { status: 422 }],
    ])
    const res = await subscribe({ request: subscribeReq({ email: 'a@b.co' }), env })
    expect(res.status).toBe(502)
  })
})

describe('email-unsubscribe', () => {
  const url = t => `https://qa-lens.com/api/email-unsubscribe?token=${t}`

  it('GET shows confirm form and does not delete', async () => {
    const calls = mockFetch([])
    const res = await unsubGet({ request: new Request(url(TOKEN)), env })
    expect(await res.text()).toContain('method="POST"')
    expect(calls).toHaveLength(0)
  })

  it('rejects non-uuid token (no PostgREST filter injection)', async () => {
    const calls = mockFetch([])
    await unsubPost({ request: new Request(url('x,or=(id.neq.0)'), { method: 'POST' }), env })
    expect(calls).toHaveLength(0)
  })

  it('POST deletes by token', async () => {
    const calls = mockFetch([])
    await unsubPost({ request: new Request(url(TOKEN), { method: 'POST' }), env })
    expect(calls[0].init.method).toBe('DELETE')
    expect(calls[0].url).toContain(`token=eq.${TOKEN}`)
  })
})

describe('_email', () => {
  it('article mail escapes title and carries one-click unsubscribe headers', () => {
    const m = articleEmail(env, { email: 'a@b.co', token: TOKEN }, { title: '<script>x</script>', excerpt: '', slug: 'a b' })
    expect(m.html).not.toContain('<script>')
    expect(m.html).toContain('/blog/a%20b')
    expect(m.headers['List-Unsubscribe']).toBe(`<https://qa-lens.com/api/email-unsubscribe?token=${TOKEN}>`)
    expect(m.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click')
  })

  it('sendBatch splits into chunks of 100 and counts failures', async () => {
    let n = 0
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: n++ === 1 ? 500 : 200 })))
    const msgs = Array.from({ length: 250 }, (_, i) => ({ to: [`u${i}@b.co`], subject: 's', html: 'h' }))
    expect(await sendBatch(env, msgs)).toEqual({ sent: 150, failed: 100 })
    expect(fetch).toHaveBeenCalledTimes(3)
  })
})
