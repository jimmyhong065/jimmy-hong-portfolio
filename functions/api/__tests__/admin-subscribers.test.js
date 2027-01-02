import { afterEach, expect, it, vi } from 'vitest'

vi.mock('../_auth.js', () => ({ requireAdmin: vi.fn(async () => null) }))
const { requireAdmin } = await import('../_auth.js')
const { onRequestDelete } = await import('../admin/subscribers.js')

const env = { SUPABASE_URL: 'https://p.supabase.co', SUPABASE_SERVICE_KEY: 'k' }
const ID = '123e4567-e89b-42d3-a456-426614174000'
const req = body => new Request('https://qa-lens.com/api/admin/subscribers', { method: 'DELETE', body: JSON.stringify(body) })

afterEach(() => {
  vi.unstubAllGlobals()
  requireAdmin.mockResolvedValue(null)
})

it('rejects non-admin before touching DB', async () => {
  requireAdmin.mockResolvedValueOnce(new Response('{}', { status: 401 }))
  vi.stubGlobal('fetch', vi.fn())
  expect((await onRequestDelete({ request: req({ id: ID }), env })).status).toBe(401)
  expect(fetch).not.toHaveBeenCalled()
})

it('rejects non-uuid id (no PostgREST filter injection)', async () => {
  vi.stubGlobal('fetch', vi.fn())
  expect((await onRequestDelete({ request: req({ id: 'x,or=(id.neq.0)' }), env })).status).toBe(400)
  expect(fetch).not.toHaveBeenCalled()
})

it('deletes exactly one row by id', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify([{ id: ID }]), { status: 200 })))
  const res = await onRequestDelete({ request: req({ id: ID }), env })
  expect(await res.json()).toEqual({ deleted: 1 })
  expect(fetch.mock.calls[0][0]).toBe(`https://p.supabase.co/rest/v1/email_subscribers?id=eq.${ID}`)
  expect(fetch.mock.calls[0][1].method).toBe('DELETE')
})

it('404 when nothing matched', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('[]', { status: 200 })))
  expect((await onRequestDelete({ request: req({ id: ID }), env })).status).toBe(404)
})
