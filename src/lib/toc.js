export function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s一-鿿-]/g, '')
    .trim()
    .replace(/\s+/g, (match) => '-'.repeat(match.length))
}

function extractCustomId(raw) {
  const m = raw.match(/\s*\{#([^}]+)\}\s*$/)
  return m ? m[1] : null
}

function stripCustomId(raw) {
  return raw.replace(/\s*\{#[^}]+\}\s*$/, '').trim()
}

export function headingId(raw) {
  return extractCustomId(raw) ?? slugify(stripCustomId(raw))
}

export function headingText(raw) {
  return stripCustomId(raw)
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' }

function decodeEntities(text) {
  return text.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, name) => ENTITIES[name])
}

// HTML 內文（後台編輯器存過的文章）：id 規則要跟 MarkdownContent 的 addHeadingIds 一致，
// 已有 id 就沿用，沒有就用去掉標籤後的文字 slugify。
function parseHtmlHeadings(html) {
  const matches = [...html.matchAll(/<(h[23])([^>]*)>([\s\S]*?)<\/\1>/gi)]
  return matches.map(([, tag, attrs, inner]) => {
    const raw = inner.replace(/<[^>]+>/g, '').trim()
    const idAttr = attrs.match(/\bid=["']([^"']+)["']/)
    return {
      level: Number(tag[1]),
      text: decodeEntities(raw).trim(),
      id: idAttr ? idAttr[1] : slugify(raw),
    }
  })
}

// 內文手寫的「目錄」段落不放進自動目錄，避免目錄裡出現一項「目錄」。
const isTocSection = (h) => h.text === '目錄'

export function parseHeadings(markdown) {
  if (!markdown) return []
  if (markdown.trimStart().startsWith('<')) return parseHtmlHeadings(markdown).filter(h => !isTocSection(h))
  const matches = [...markdown.matchAll(/^(#{2,3})\s+(.+)$/gm)]
  return matches.map(([, hashes, raw]) => {
    const trimmed = raw.trim()
    return {
      level: hashes.length,
      text: headingText(trimmed),
      id: headingId(trimmed),
    }
  }).filter(h => !isTocSection(h))
}

// 頁面已用 post.title 顯示 H1，內文開頭若也有 H1 就拿掉，避免重複。
// markdown 只比對單一個 #：內文若以 ## / ### 開頭，那是章節標題，不能刪。
// HTML（後台編輯器存過的文章）開頭的 <h1>…</h1> 同樣拿掉。
export function stripLeadingH1(content) {
  if (content?.trimStart().startsWith('<')) {
    return content.replace(/^\s*<h1[\s>][\s\S]*?<\/h1>\s*/i, '')
  }
  return content?.replace(/^\s*#(?!#)[^\n]*\n?/, '')
}
