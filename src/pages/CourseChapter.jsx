import { useState, useEffect, useRef, useMemo } from 'react'
import { useParams, useSearchParams, Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import Nav from '../components/Nav'
import Footer from '../components/Footer'
import MarkdownContent from '../components/MarkdownContent'
import TableOfContents from '../components/TableOfContents'
import { supabase } from '../lib/supabase'
import { useCourse, adjacentChapters } from '../hooks/useCourse'
import { useReadingProgress } from '../hooks/useReadingProgress'
import { useReadHistory } from '../hooks/useReadHistory'
import { useActiveHeading } from '../hooks/useActiveHeading'
import { parseHeadings, stripLeadingH1 } from '../lib/toc'

export default function CourseChapter() {
  const { slug, chapterSlug } = useParams()
  const [searchParams] = useSearchParams()
  const preview = searchParams.get('preview') === '1'
  const qs = preview ? '?preview=1' : ''

  const { course, chapters } = useCourse(slug, { preview })
  // 以「章節 + 預覽模式」當 key：結果的 key 跟目前不同就是還在載入，不必在 effect 裡同步 setLoading。
  const fetchKey = `${chapterSlug}|${preview}`
  const [result, setResult] = useState({ key: null, post: null })
  const loading = result.key !== fetchKey
  const post = loading ? null : result.post
  const progress = useReadingProgress()
  const { markRead } = useReadHistory()
  const markedRef = useRef(false)

  useEffect(() => {
    let cancelled = false
    markedRef.current = false
    let q = supabase.from('posts').select('*').eq('slug', chapterSlug)
    if (!preview) q = q.eq('published', true)
    q.single().then(({ data }) => {
      if (cancelled) return
      setResult({ key: fetchKey, post: data })
    })
    return () => { cancelled = true }
  }, [chapterSlug, preview, fetchKey])

  useEffect(() => {
    if (progress >= 80 && !markedRef.current && chapterSlug) {
      markRead(chapterSlug)
      markedRef.current = true
    }
  }, [progress, chapterSlug, markRead])

  const headings = useMemo(() => parseHeadings(post?.content), [post?.content])
  const activeId = useActiveHeading(headings)
  const showToc = headings.length >= 2

  const { prev, next } = adjacentChapters(chapters, chapterSlug)

  if (loading) return <div className="min-h-screen bg-white" />
  if (!post) {
    return (
      <>
        <Nav />
        <main className="max-w-3xl mx-auto px-6 py-24 text-center text-gray-500">找不到章節</main>
        <Footer />
      </>
    )
  }

  return (
    <>
      <Helmet>
        <title>{post.title}{course ? ` — ${course.title}` : ''}</title>
        <link rel="canonical" href={`https://qa-lens.com/course/${slug}/${chapterSlug}`} />
      </Helmet>
      <div className="fixed top-0 left-0 h-0.5 bg-gray-900 z-50 transition-all" style={{ width: `${progress}%` }} />
      <Nav />
      <main className={`${showToc ? 'max-w-5xl' : 'max-w-3xl'} mx-auto px-6 sm:px-12 py-16`}>
        <div className={showToc ? 'lg:grid lg:grid-cols-[1fr_220px] lg:gap-12' : ''}>
          <article className="min-w-0">
            <Link to={`/course/${slug}${qs}`} className="text-xs text-gray-400 hover:text-gray-700 mb-6 inline-block">
              ← {course?.title ?? '系列'}
            </Link>
            <h1 className="text-2xl font-bold mb-8">{post.title}</h1>
            {showToc && (
              <div className="lg:hidden mb-8">
                <TableOfContents headings={headings} activeId={activeId} mobile />
              </div>
            )}
            <MarkdownContent content={stripLeadingH1(post.content)} />

            <div className="mt-12 pt-8 border-t border-gray-100 grid grid-cols-2 gap-4">
              {prev ? (
                <Link to={`/course/${slug}/${prev.slug}${qs}`} className="text-sm text-gray-600 hover:text-gray-900">
                  ← {prev.title}
                </Link>
              ) : <span />}
              {next ? (
                <Link to={`/course/${slug}/${next.slug}${qs}`} className="text-sm text-gray-600 hover:text-gray-900 text-right">
                  {next.title} →
                </Link>
              ) : <span />}
            </div>
          </article>
          {showToc && (
            <aside className="hidden lg:block">
              <div className="sticky top-24">
                <TableOfContents headings={headings} activeId={activeId} />
              </div>
            </aside>
          )}
        </div>
      </main>
      <Footer />
    </>
  )
}
