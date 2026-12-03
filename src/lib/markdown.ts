import DOMPurify from 'dompurify'
import { marked } from 'marked'
import type { TocItem } from '../types'

marked.setOptions({ breaks: true, gfm: true })

function headingId(text: string, index: number): string {
  const slug = text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .slice(0, 60)
  return `h-${index}-${slug || 'section'}`
}

/** Extract h2/h3 headings from Markdown for the auto table of contents. */
export function extractToc(markdown: string): TocItem[] {
  const items: TocItem[] = []
  const lines = markdown.split('\n')
  let index = 0
  for (const line of lines) {
    const match = /^(#{2,3})\s+(.+)$/.exec(line.trim())
    if (match) {
      index += 1
      items.push({ id: headingId(match[2], index), text: match[2].trim(), level: match[1].length })
    }
  }
  return items
}

/**
 * Render Markdown to sanitized HTML. Headings get stable ids so the
 * table of contents can link to them. Code blocks are wrapped so the
 * reader can add a one-click copy button.
 */
export function renderMarkdown(markdown: string): string {
  const renderer = new marked.Renderer()
  let headingIndex = 0
  renderer.heading = ({ text, depth }: { text: string; depth: number }) => {
    headingIndex += 1
    const id = headingId(text, headingIndex)
    return `<h${depth} id="${id}">${text}</h${depth}>`
  }
  renderer.code = ({ text, lang }: { text: string; lang?: string }) => {
    const label = lang ? lang : 'code'
    const escaped = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
    return `<div class="code-block" data-lang="${label}"><pre><code>${escaped}</code></pre></div>`
  }
  const raw = marked.parse(markdown, { renderer }) as string
  return DOMPurify.sanitize(raw, { ADD_ATTR: ['target', 'rel'] })
}

/** Strip Markdown formatting to plain text (for excerpts / word counts). */
export function plainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/[#>*_\-[\]()!]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
