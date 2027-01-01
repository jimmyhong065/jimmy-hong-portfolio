import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('react-helmet-async', () => ({ Helmet: () => null }))

vi.mock('../../hooks/useCourse', () => ({
  useCourse: vi.fn(),
  adjacentChapters: vi.fn(() => ({ prev: null, next: { slug: 'c2', title: '第二章' } })),
}))
vi.mock('../../hooks/useReadingProgress', () => ({ useReadingProgress: () => 0 }))
vi.mock('../../hooks/useActiveHeading', () => ({ useActiveHeading: () => '' }))
vi.mock('../../hooks/useReadHistory', () => ({
  useReadHistory: () => ({ isRead: () => false, markRead: vi.fn() }),
}))
vi.mock('../../components/MarkdownContent', () => ({
  default: ({ content }) => <div data-testid="md">{content}</div>,
}))
vi.mock('../../components/Nav', () => ({ default: () => null }))
vi.mock('../../components/Footer', () => ({ default: () => null }))

const chapterPost = { slug: 'c1', title: '第一章', content: '# 第一章\n內文內容' }

vi.mock('../../lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({ single: () => Promise.resolve({ data: chapterPost, error: null }) }),
          single: () => Promise.resolve({ data: chapterPost, error: null }),
        }),
      }),
    }),
  },
}))

import { useCourse } from '../../hooks/useCourse'
import CourseChapter from '../CourseChapter'

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/course/:slug/:chapterSlug" element={<CourseChapter />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('CourseChapter', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    chapterPost.content = '# 第一章\n內文內容'
    useCourse.mockReturnValue({
      course: { title: 'QA 溝通課' },
      chapters: [{ slug: 'c1', title: '第一章' }, { slug: 'c2', title: '第二章' }],
      loading: false,
      notFound: false,
    })
  })

  it('renders chapter content and next-chapter nav', async () => {
    renderAt('/course/qa-comm/c1')
    await waitFor(() => expect(screen.getByTestId('md')).toBeInTheDocument())
    expect(screen.getByText('內文內容', { exact: false })).toBeInTheDocument()
    expect(screen.getByText('第二章', { exact: false })).toBeInTheDocument()
  })

  it('shows a table of contents when the chapter has two or more sections', async () => {
    chapterPost.content = '# 第一章\n內文內容\n\n## 第一節\n\nA\n\n## 第二節\n\nB'
    renderAt('/course/qa-comm/c1')
    await waitFor(() => expect(screen.getByTestId('md')).toBeInTheDocument())
    const links = screen.getAllByRole('link', { name: '第一節' })
    expect(links.length).toBeGreaterThan(0)
    expect(links[0]).toHaveAttribute('href', '#第一節')
    expect(screen.getAllByRole('link', { name: '第二節' }).length).toBeGreaterThan(0)
  })

  it('hides the table of contents when the chapter has fewer than two sections', async () => {
    chapterPost.content = '# 第一章\n內文內容\n\n## 唯一一節\n\nA'
    renderAt('/course/qa-comm/c1')
    await waitFor(() => expect(screen.getByTestId('md')).toBeInTheDocument())
    expect(screen.queryByText('目錄')).not.toBeInTheDocument()
  })
})
