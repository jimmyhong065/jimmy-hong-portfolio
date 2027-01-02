import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { describe, expect, it, vi } from 'vitest'
import Privacy from '../Privacy'

vi.mock('../../components/Nav', () => ({ default: () => null }))
vi.mock('../../components/Footer', () => ({ default: () => null }))

describe('Privacy', () => {
  it('covers every data source the site collects', () => {
    render(<HelmetProvider><MemoryRouter><Privacy /></MemoryRouter></HelmetProvider>)
    expect(screen.getByRole('heading', { level: 1, name: '隱私權政策' })).toBeInTheDocument()
    for (const source of ['Email 訂閱', 'FAQ 聯絡表單', '瀏覽器推播通知', 'Google Analytics 4', 'Cloudflare']) {
      expect(screen.getAllByText(source).length).toBeGreaterThan(0)
    }
    expect(screen.getByRole('link', { name: 'FAQ 聯絡表單' })).toHaveAttribute('href', '/faq')
  })
})
