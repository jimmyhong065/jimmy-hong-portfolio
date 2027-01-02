import { fetchPublishedCourses, courseSlugMap, postPath } from './_courses.js'

const SUPABASE_URL = 'https://sfzewfqqxvahnhjxstsw.supabase.co'
const SUPABASE_ANON_KEY = 'sb_publishable_3BlJ87PFI0akUX4YcfKIrw_3szffex2'
const SITE_URL = 'https://qa-lens.com'

const STATIC_PAGES = [
  { url: '/', priority: '1.0', changefreq: 'weekly' },
  { url: '/blog', priority: '0.9', changefreq: 'daily' },
  { url: '/projects', priority: '0.8', changefreq: 'weekly' },
  { url: '/services', priority: '0.7', changefreq: 'monthly' },
  { url: '/about', priority: '0.7', changefreq: 'monthly' },
  { url: '/photo', priority: '0.8', changefreq: 'weekly' },
  { url: '/faq', priority: '0.6', changefreq: 'monthly' },
  { url: '/privacy', priority: '0.3', changefreq: 'yearly' },
]

const XML_HEADERS = {
  'Content-Type': 'application/xml; charset=utf-8',
  'Cache-Control': 'public, max-age=3600',
}

function buildXml(posts, projects, courses = []) {
  const slugById = courseSlugMap(courses)
  const staticUrls = STATIC_PAGES.map(p => `
  <url>
    <loc>${SITE_URL}${p.url}</loc>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`).join('')

  const postUrls = Array.isArray(posts) ? posts.map(p => `
  <url>
    <loc>${SITE_URL}${postPath(p, slugById)}</loc>
    <lastmod>${p.published_at ? p.published_at.slice(0, 10) : ''}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`).join('') : ''

  const projectUrls = Array.isArray(projects) ? projects.map(p => `
  <url>
    <loc>${SITE_URL}/projects/${p.id}</loc>
    <lastmod>${p.created_at ? p.created_at.slice(0, 10) : ''}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`).join('') : ''

  const courseUrls = courses.map(c => `
  <url>
    <loc>${SITE_URL}/course/${c.slug}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`).join('')

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${staticUrls}${courseUrls}${postUrls}${projectUrls}
</urlset>`
}

export async function onRequest() {
  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)

  try {
    const [postsRes, projectsRes, courses] = await Promise.all([
      fetch(`${SUPABASE_URL}/rest/v1/posts?select=slug,course_id,published_at&published=eq.true&order=published_at.desc`, { headers, signal: controller.signal }),
      fetch(`${SUPABASE_URL}/rest/v1/projects?select=id,created_at`, { headers, signal: controller.signal }),
      fetchPublishedCourses(controller.signal),
    ])
    clearTimeout(timer)
    const [posts, projects] = await Promise.all([postsRes.json(), projectsRes.json()])
    return new Response(buildXml(posts, projects, courses), { headers: XML_HEADERS })
  } catch {
    clearTimeout(timer)
    return new Response(buildXml([], []), { headers: XML_HEADERS })
  }
}
