// src/pages/admin/__tests__/AdminSubscribers.test.jsx
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import AdminSubscribers from '../AdminSubscribers'

const SUBSCRIBERS = [
  { id: '11111111-1111-4111-8111-111111111111', email: 'alice@example.com', confirmed: true, created_at: '2026-05-01T00:00:00Z' },
  { id: '22222222-2222-4222-8222-222222222222', email: 'bob@example.com', confirmed: false, created_at: '2026-06-01T00:00:00Z' },
]
const POSTS = [
  { slug: 'leader-collab', title: 'Leader 說要改善流程', excerpt: 'QA 與 Leader 協作' },
]

vi.mock('../../../lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => {
      return {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: POSTS }),
      }
    }),
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: { access_token: 'test-token' } } }),
    },
  },
}))

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async (url, init = {}) => {
    if (url === '/api/admin/subscribers' && init.method === 'DELETE') {
      return new Response(JSON.stringify({ deleted: 1 }), { status: 200 })
    }
    if (url === '/api/admin/subscribers') {
      return new Response(JSON.stringify(SUBSCRIBERS), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }
    return new Response(JSON.stringify({}), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    })
  }))
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

function renderPage() {
  return render(<MemoryRouter><AdminSubscribers /></MemoryRouter>)
}

describe('AdminSubscribers', () => {
  it('shows confirmed subscriber count', async () => {
    renderPage()
    await screen.findByText('alice@example.com')
    expect(screen.getByText(/1.*已確認訂閱者/)).toBeInTheDocument()
    expect(fetch.mock.calls[0][1].headers.get('Authorization')).toBe('Bearer test-token')
  })

  it('shows confirmed and pending status badges', async () => {
    renderPage()
    await screen.findByText('alice@example.com')
    expect(screen.getByText('✅ 已確認')).toBeInTheDocument()
    expect(screen.getByText('⏳ 待確認')).toBeInTheDocument()
  })

  it('send button disabled when no article selected', async () => {
    renderPage()
    await screen.findByText('alice@example.com')
    expect(screen.getByRole('button', { name: '發送通知' })).toBeDisabled()
  })

  it('shows email preview when article selected', async () => {
    renderPage()
    await screen.findByText('alice@example.com')
    const searchInput = screen.getByPlaceholderText('搜尋文章標題…')
    fireEvent.focus(searchInput)
    fireEvent.click(screen.getByRole('button', { name: 'Leader 說要改善流程' }))
    expect(screen.getAllByText('Leader 說要改善流程').length).toBeGreaterThan(0)
  })

  it('deletes a subscriber after confirm', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: '刪除 alice@example.com' }))
    await vi.waitFor(() => expect(screen.queryByText('alice@example.com')).not.toBeInTheDocument())
    const del = fetch.mock.calls.find(c => c[1]?.method === 'DELETE')
    expect(JSON.parse(del[1].body)).toEqual({ id: '11111111-1111-4111-8111-111111111111' })
    expect(screen.getByText('bob@example.com')).toBeInTheDocument()
  })

  it('does nothing when confirm is cancelled', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: '刪除 alice@example.com' }))
    expect(fetch.mock.calls.some(c => c[1]?.method === 'DELETE')).toBe(false)
    expect(screen.getByText('alice@example.com')).toBeInTheDocument()
  })
})
