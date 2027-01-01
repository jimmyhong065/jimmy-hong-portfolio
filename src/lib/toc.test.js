import { describe, it, expect } from 'vitest'
import { slugify, parseHeadings, stripLeadingH1 } from './toc'

describe('slugify', () => {
  it('lowercases ascii', () => expect(slugify('Hello World')).toBe('hello-world'))
  it('keeps chinese characters', () => expect(slugify('測試方法')).toBe('測試方法'))
  it('removes special chars', () => expect(slugify('A: B & C')).toBe('a-b--c'))
  it('trims and collapses spaces', () => expect(slugify('  foo  bar  ')).toBe('foo--bar'))
})

describe('parseHeadings', () => {
  it('extracts h2 and h3', () => {
    const md = '## First\n\nsome text\n\n### Sub\n\n## Second'
    expect(parseHeadings(md)).toEqual([
      { level: 2, text: 'First', id: 'first' },
      { level: 3, text: 'Sub', id: 'sub' },
      { level: 2, text: 'Second', id: 'second' },
    ])
  })
  it('ignores h1', () => {
    expect(parseHeadings('# Title\n## Section')).toHaveLength(1)
  })
  it('returns empty array for no headings', () => {
    expect(parseHeadings('just text')).toEqual([])
  })
})

describe('stripLeadingH1', () => {
  it('removes a leading h1', () => {
    expect(stripLeadingH1('# Title\n\nBody')).toBe('\nBody')
  })
  it('removes a leading h1 after blank lines', () => {
    expect(stripLeadingH1('\n\n# Title\nBody')).toBe('Body')
  })
  it('keeps a leading h2', () => {
    const md = '## First section\n\nBody'
    expect(stripLeadingH1(md)).toBe(md)
  })
  it('keeps a leading h3', () => {
    const md = '### Sub\nBody'
    expect(stripLeadingH1(md)).toBe(md)
  })
  it('only removes the first h1', () => {
    expect(stripLeadingH1('# A\nText\n# B')).toBe('Text\n# B')
  })
  it('leaves content without a heading unchanged', () => {
    expect(stripLeadingH1('Just text\n# Later')).toBe('Just text\n# Later')
  })
  it('removes a leading HTML h1', () => {
    expect(stripLeadingH1('<h1>Title</h1><p>Body</p>')).toBe('<p>Body</p>')
  })
  it('removes a leading HTML h1 with attributes and inline tags', () => {
    expect(stripLeadingH1('\n<h1 class="x"><strong>T</strong></h1>\n<p>B</p>')).toBe('<p>B</p>')
  })
  it('keeps a leading HTML h2', () => {
    const html = '<h2>S</h2><p>B</p>'
    expect(stripLeadingH1(html)).toBe(html)
  })
  it('keeps an HTML h1 that is not at the start', () => {
    const html = '<p>A</p><h1>T</h1>'
    expect(stripLeadingH1(html)).toBe(html)
  })
  it('handles empty and missing content', () => {
    expect(stripLeadingH1('')).toBe('')
    expect(stripLeadingH1(undefined)).toBeUndefined()
    expect(stripLeadingH1(null)).toBeUndefined()
  })
})

describe('parseHeadings with HTML content', () => {
  it('extracts h2 and h3 from HTML', () => {
    const html = '<p>intro</p><h2>First</h2><p>x</p><h3>Sub Part</h3><h2>Second</h2>'
    expect(parseHeadings(html)).toEqual([
      { level: 2, text: 'First', id: 'first' },
      { level: 3, text: 'Sub Part', id: 'sub-part' },
      { level: 2, text: 'Second', id: 'second' },
    ])
  })
  it('keeps an existing id attribute', () => {
    expect(parseHeadings('<h2 id="custom">Title</h2>')).toEqual([
      { level: 2, text: 'Title', id: 'custom' },
    ])
  })
  it('strips inline tags and decodes entities in the text', () => {
    const [h] = parseHeadings('<h2><strong>A</strong> &amp; B</h2>')
    expect(h.text).toBe('A & B')
  })
  it('uses the same id as MarkdownContent addHeadingIds', () => {
    const inner = '<strong>A</strong> &amp; B'
    const [h] = parseHeadings(`<h2>${inner}</h2>`)
    expect(h.id).toBe(slugify(inner.replace(/<[^>]+>/g, '').trim()))
  })
  it('ignores h1 and h4', () => {
    expect(parseHeadings('<h1>T</h1><h4>D</h4><h2>S</h2>')).toHaveLength(1)
  })
  it('handles leading whitespace before HTML', () => {
    expect(parseHeadings('  \n<h2>S</h2>')).toHaveLength(1)
  })
  it('returns empty array for missing content', () => {
    expect(parseHeadings(undefined)).toEqual([])
    expect(parseHeadings(null)).toEqual([])
  })
})

describe('parseHeadings skips a hand-written TOC section', () => {
  it('skips a markdown "目錄" heading', () => {
    expect(parseHeadings('## 目錄\n\n1. a\n\n## 正文').map(h => h.text)).toEqual(['正文'])
  })
  it('skips an HTML "目錄" heading', () => {
    expect(parseHeadings('<h2>目錄</h2><ol></ol><h2>正文</h2>').map(h => h.text)).toEqual(['正文'])
  })
  it('keeps headings that merely contain the word', () => {
    expect(parseHeadings('## 目錄結構怎麼規劃')).toHaveLength(1)
  })
})
