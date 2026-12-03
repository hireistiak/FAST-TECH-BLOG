/** Small shared helpers: slugs, dates, spam guards, localStorage. */

/** Bengali-aware slug: keeps Bengali letters, lowercases Latin, joins with `-`. */
export function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
}

export function formatDate(timestamp: number | null | undefined): string {
  if (!timestamp) return ''
  return new Date(timestamp).toLocaleDateString('bn-BD', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function formatDateTime(timestamp: number | null | undefined): string {
  if (!timestamp) return ''
  return new Date(timestamp).toLocaleString('bn-BD', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** Estimated reading time in minutes (Bengali + English words, ~200 wpm). */
export function readingMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 200))
}

const COOLDOWN_KEY = 'ftb-submit-cooldown'
export const SUBMIT_COOLDOWN_MS = 30_000

/** True when the visitor must wait before submitting again (30s cooldown). */
export function isOnCooldown(): boolean {
  const last = Number(localStorage.getItem(COOLDOWN_KEY) ?? 0)
  return Date.now() - last < SUBMIT_COOLDOWN_MS
}

export function remainingCooldownSeconds(): number {
  const last = Number(localStorage.getItem(COOLDOWN_KEY) ?? 0)
  return Math.max(0, Math.ceil((SUBMIT_COOLDOWN_MS - (Date.now() - last)) / 1000))
}

export function markSubmitted(): void {
  localStorage.setItem(COOLDOWN_KEY, String(Date.now()))
}

/** Honeypot check — a filled hidden field means a bot. */
export function isHoneypotFilled(value: string): boolean {
  return value.trim() !== ''
}

// --- Bookmarks (localStorage) -------------------------------------------------

const BOOKMARKS_KEY = 'ftb-bookmarks'

export function getBookmarks(): string[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY)
    return raw ? (JSON.parse(raw) as string[]) : []
  } catch {
    return []
  }
}

export function isBookmarked(slug: string): boolean {
  return getBookmarks().includes(slug)
}

export function toggleBookmark(slug: string): boolean {
  const list = getBookmarks()
  const next = list.includes(slug) ? list.filter((s) => s !== slug) : [...list, slug]
  localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next))
  return next.includes(slug)
}

// --- Reactions (one per post per reaction, per browser) -------------------------

export function hasReacted(slug: string, key: string): boolean {
  return localStorage.getItem(`ftb-react:${slug}:${key}`) === '1'
}

export function markReacted(slug: string, key: string): void {
  localStorage.setItem(`ftb-react:${slug}:${key}`, '1')
}

export function hasUpvotedSuggestion(id: string): boolean {
  return localStorage.getItem(`ftb-upvote:${id}`) === '1'
}

export function markUpvotedSuggestion(id: string): void {
  localStorage.setItem(`ftb-upvote:${id}`, '1')
}
