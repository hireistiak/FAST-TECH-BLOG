/**
 * All Firestore data access lives here — UI components never import
 * `firebase/firestore` directly. Visitor reads are paginated (Load More)
 * and lightly cached so the Firestore free-plan read quota lasts.
 */
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  setDoc,
  startAfter,
  updateDoc,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'
import { db } from './firebase'
import { slugify } from './utils'
import type {
  BlogComment,
  Category,
  Post,
  PostStatus,
  ReactionKey,
  SiteSettings,
  Suggestion,
  SuggestionStatus,
} from '../types'

export const PAGE_SIZE = 6
export const ADMIN_PAGE_SIZE = 12

const DEFAULT_SETTINGS: SiteSettings = {
  blogName: 'ফাস্ট টেক ব্লগ',
  tagline: 'টিপস, ট্রিকস ও অভিজ্ঞতার গল্প',
  about: '',
  socials: { facebook: '', youtube: '', instagram: '', twitter: '', linkedin: '', github: '' },
}

// --- tiny in-memory cache (60s) to save Firestore reads ----------------------

interface CacheEntry<T> {
  value: T
  expires: number
}
const cache = new Map<string, CacheEntry<unknown>>()

function cached<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
  const hit = cache.get(key) as CacheEntry<T> | undefined
  if (hit && hit.expires > Date.now()) return Promise.resolve(hit.value)
  return loader().then((value) => {
    cache.set(key, { value, expires: Date.now() + ttlMs })
    return value
  })
}

export function invalidateCache(keys: string[] = []): void {
  if (keys.length === 0) cache.clear()
  else keys.forEach((k) => cache.delete(k))
}

// --- mappers ------------------------------------------------------------------

function toPost(snap: QueryDocumentSnapshot<DocumentData> | DocumentData & { id: string }): Post {
  const d = snap.data ? (snap as QueryDocumentSnapshot<DocumentData>).data() : (snap as DocumentData)
  return {
    id: snap.id,
    title: d.title ?? '',
    slug: d.slug ?? '',
    categoryId: d.categoryId ?? '',
    categoryName: d.categoryName ?? '',
    excerpt: d.excerpt ?? '',
    content: d.content ?? '',
    thumbnailUrl: d.thumbnailUrl ?? '',
    seoDescription: d.seoDescription ?? '',
    tags: Array.isArray(d.tags) ? d.tags : [],
    pinned: Boolean(d.pinned),
    status: (d.status ?? 'draft') as PostStatus,
    views: Number(d.views ?? 0),
    reactions: {
      useful: Number(d.reactions?.useful ?? 0),
      helpful: Number(d.reactions?.helpful ?? 0),
      awesome: Number(d.reactions?.awesome ?? 0),
    },
    publishedAt: d.publishedAt ?? null,
    scheduledAt: d.scheduledAt ?? null,
    createdAt: Number(d.createdAt ?? 0),
    updatedAt: Number(d.updatedAt ?? 0),
  }
}

function toCategory(snap: QueryDocumentSnapshot<DocumentData>): Category {
  const d = snap.data()
  return {
    id: snap.id,
    name: d.name ?? '',
    slug: d.slug ?? '',
    description: d.description ?? '',
    color: d.color ?? '',
    createdAt: Number(d.createdAt ?? 0),
  }
}

function toComment(snap: QueryDocumentSnapshot<DocumentData>): BlogComment {
  const d = snap.data()
  return {
    id: snap.id,
    postId: d.postId ?? '',
    postSlug: d.postSlug ?? '',
    authorName: d.authorName ?? '',
    text: d.text ?? '',
    status: d.status ?? 'pending',
    createdAt: Number(d.createdAt ?? 0),
  }
}

function toSuggestion(snap: QueryDocumentSnapshot<DocumentData>): Suggestion {
  const d = snap.data()
  return {
    id: snap.id,
    title: d.title ?? '',
    description: d.description ?? '',
    authorName: d.authorName ?? '',
    upvotes: Number(d.upvotes ?? 0),
    status: (d.status ?? 'open') as SuggestionStatus,
    createdAt: Number(d.createdAt ?? 0),
  }
}

// --- visitor: settings & categories -------------------------------------------

export async function getSiteSettings(): Promise<SiteSettings> {
  return cached('settings', 60_000, async () => {
    const snap = await getDoc(doc(db, 'settings', 'site'))
    if (!snap.exists()) return DEFAULT_SETTINGS
    const d = snap.data()
    return {
      blogName: d.blogName ?? DEFAULT_SETTINGS.blogName,
      tagline: d.tagline ?? DEFAULT_SETTINGS.tagline,
      about: d.about ?? '',
      socials: { ...DEFAULT_SETTINGS.socials, ...(d.socials ?? {}) },
    }
  })
}

export async function listCategories(): Promise<Category[]> {
  return cached('categories', 60_000, async () => {
    const snap = await getDocs(query(collection(db, 'categories'), orderBy('name', 'asc')))
    return snap.docs.map(toCategory)
  })
}

// --- visitor: posts -------------------------------------------------------------

export interface PostPage {
  posts: Post[]
  lastDoc: QueryDocumentSnapshot<DocumentData> | null
  hasMore: boolean
}

function sortPinnedFirst(posts: Post[]): Post[] {
  return [...posts].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    return (b.publishedAt ?? 0) - (a.publishedAt ?? 0)
  })
}

export async function listPublishedPosts(options: {
  categoryId?: string
  after?: QueryDocumentSnapshot<DocumentData> | null
  pageSize?: number
} = {}): Promise<PostPage> {
  const pageSize = options.pageSize ?? PAGE_SIZE
  const constraints = [
    where('status', '==', 'published'),
    ...(options.categoryId ? [where('categoryId', '==', options.categoryId)] : []),
    orderBy('publishedAt', 'desc'),
    ...(options.after ? [startAfter(options.after)] : []),
    limit(pageSize + 1),
  ]
  const snap = await getDocs(query(collection(db, 'posts'), ...constraints))
  const hasMore = snap.docs.length > pageSize
  const docs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs
  return {
    posts: sortPinnedFirst(docs.map(toPost)),
    lastDoc: docs.length > 0 ? docs[docs.length - 1] : null,
    hasMore,
  }
}

/** Client-side instant search (Firestore has no full-text search). */
export async function searchPosts(term: string): Promise<Post[]> {
  const needle = term.trim().toLowerCase()
  if (!needle) return []
  const snap = await getDocs(
    query(collection(db, 'posts'), where('status', '==', 'published'), orderBy('publishedAt', 'desc'), limit(60)),
  )
  return snap.docs
    .map(toPost)
    .filter((p) =>
      [p.title, p.excerpt, p.categoryName ?? '', ...(p.tags ?? [])]
        .join(' ')
        .toLowerCase()
        .includes(needle),
    )
    .slice(0, 12)
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  const snap = await getDocs(
    query(collection(db, 'posts'), where('slug', '==', slug), where('status', '==', 'published'), limit(1)),
  )
  return snap.empty ? null : toPost(snap.docs[0])
}

export async function getRelatedPosts(post: Post, count = 3): Promise<Post[]> {
  const snap = await getDocs(
    query(
      collection(db, 'posts'),
      where('status', '==', 'published'),
      where('categoryId', '==', post.categoryId),
      orderBy('publishedAt', 'desc'),
      limit(count + 1),
    ),
  )
  return snap.docs.map(toPost).filter((p) => p.id !== post.id).slice(0, count)
}

export async function getPrevNextPosts(post: Post): Promise<{ prev: Post | null; next: Post | null }> {
  const snap = await getDocs(
    query(collection(db, 'posts'), where('status', '==', 'published'), orderBy('publishedAt', 'desc'), limit(100)),
  )
  const all = snap.docs.map(toPost)
  const index = all.findIndex((p) => p.id === post.id)
  if (index === -1) return { prev: null, next: null }
  return { prev: all[index - 1] ?? null, next: all[index + 1] ?? null }
}

export async function incrementView(postId: string): Promise<void> {
  await updateDoc(doc(db, 'posts', postId), { views: increment(1) }).catch(() => undefined)
}

export async function reactToPost(postId: string, key: ReactionKey): Promise<void> {
  await updateDoc(doc(db, 'posts', postId), { [`reactions.${key}`]: increment(1) })
}

// --- visitor: comments ----------------------------------------------------------

export async function listApprovedComments(postId: string): Promise<BlogComment[]> {
  const snap = await getDocs(
    query(
      collection(db, 'comments'),
      where('postId', '==', postId),
      where('status', '==', 'approved'),
      orderBy('createdAt', 'desc'),
      limit(50),
    ),
  )
  return snap.docs.map(toComment)
}

export async function addComment(input: { postId: string; postSlug: string; authorName: string; text: string }): Promise<void> {
  await addDoc(collection(db, 'comments'), {
    ...input,
    status: 'pending',
    createdAt: Date.now(),
  })
}

// --- visitor: suggestions --------------------------------------------------------

export async function listSuggestions(): Promise<Suggestion[]> {
  const snap = await getDocs(
    query(collection(db, 'suggestions'), where('status', '!=', 'dismissed'), orderBy('upvotes', 'desc'), limit(30)),
  )
  return snap.docs.map(toSuggestion)
}

export async function addSuggestion(input: { title: string; description: string; authorName: string }): Promise<void> {
  await addDoc(collection(db, 'suggestions'), {
    ...input,
    upvotes: 0,
    status: 'open',
    createdAt: Date.now(),
  })
}

export async function upvoteSuggestion(id: string): Promise<void> {
  await updateDoc(doc(db, 'suggestions', id), { upvotes: increment(1) })
}

// --- visitor: stats ---------------------------------------------------------------

export interface SiteStats {
  totalPosts: number
  totalViews: number
  totalCategories: number
  totalSuggestions: number
}

export async function getSiteStats(): Promise<SiteStats> {
  return cached('stats', 60_000, async () => {
    const [postsCount, suggCount, postsSnap] = await Promise.all([
      getCountFromServer(query(collection(db, 'posts'), where('status', '==', 'published'))),
      getCountFromServer(query(collection(db, 'suggestions'), where('status', '==', 'open'))),
      getDocs(query(collection(db, 'posts'), where('status', '==', 'published'), limit(200))),
    ])
    const totalViews = postsSnap.docs.reduce((sum, d) => sum + Number(d.data().views ?? 0), 0)
    const categories = await listCategories()
    return {
      totalPosts: postsCount.data().count,
      totalViews,
      totalCategories: categories.length,
      totalSuggestions: suggCount.data().count,
    }
  })
}

// --- admin: overview ---------------------------------------------------------------

export interface AdminOverview {
  totalPosts: number
  totalViews: number
  pendingComments: number
  newSuggestions: number
  topPosts: Post[]
}

export async function getAdminOverview(): Promise<AdminOverview> {
  const [postsCount, pendingCount, suggCount, topSnap, viewsSnap] = await Promise.all([
    getCountFromServer(collection(db, 'posts')),
    getCountFromServer(query(collection(db, 'comments'), where('status', '==', 'pending'))),
    getCountFromServer(query(collection(db, 'suggestions'), where('status', '==', 'open'))),
    getDocs(query(collection(db, 'posts'), orderBy('views', 'desc'), limit(5))),
    getDocs(query(collection(db, 'posts'), limit(200))),
  ])
  const totalViews = viewsSnap.docs.reduce((sum, d) => sum + Number(d.data().views ?? 0), 0)
  return {
    totalPosts: postsCount.data().count,
    totalViews,
    pendingComments: pendingCount.data().count,
    newSuggestions: suggCount.data().count,
    topPosts: topSnap.docs.map(toPost),
  }
}

// --- admin: posts ---------------------------------------------------------------------

export async function adminListPosts(options: { status?: PostStatus | 'all'; search?: string } = {}): Promise<Post[]> {
  const snap = await getDocs(query(collection(db, 'posts'), orderBy('updatedAt', 'desc'), limit(100)))
  let posts = snap.docs.map(toPost)
  if (options.status && options.status !== 'all') posts = posts.filter((p) => p.status === options.status)
  const needle = (options.search ?? '').trim().toLowerCase()
  if (needle) posts = posts.filter((p) => `${p.title} ${p.excerpt}`.toLowerCase().includes(needle))
  return posts
}

export async function getPostById(id: string): Promise<Post | null> {
  const snap = await getDoc(doc(db, 'posts', id))
  return snap.exists() ? toPost({ id: snap.id, data: () => snap.data() } as unknown as QueryDocumentSnapshot<DocumentData>) : null
}

export interface PostInput {
  title: string
  slug?: string
  categoryId: string
  excerpt: string
  content: string
  thumbnailUrl?: string
  seoDescription?: string
  tags: string[]
  pinned: boolean
  status: PostStatus
  scheduledAt?: number | null
}

export async function savePost(id: string | null, input: PostInput): Promise<string> {
  const categories = await listCategories()
  const category = categories.find((c) => c.id === input.categoryId)
  let slug = (input.slug ?? '').trim() ? slugify(input.slug as string) : slugify(input.title)
  if (!slug) slug = `post-${Date.now()}`
  // Ensure the slug is unique (append -2, -3, ... when taken by another post).
  const existing = await getDocs(query(collection(db, 'posts'), where('slug', '==', slug), limit(1)))
  if (!existing.empty && existing.docs[0].id !== id) {
    let n = 2
    let candidate = `${slug}-${n}`
    for (;;) {
      const clash = await getDocs(query(collection(db, 'posts'), where('slug', '==', candidate), limit(1)))
      if (clash.empty || clash.docs[0].id === id) break
      n += 1
      candidate = `${slug}-${n}`
    }
    slug = candidate
  }
  const now = Date.now()
  const data = {
    title: input.title,
    slug,
    categoryId: input.categoryId,
    categoryName: category?.name ?? '',
    excerpt: input.excerpt,
    content: input.content,
    thumbnailUrl: input.thumbnailUrl ?? '',
    seoDescription: input.seoDescription ?? '',
    tags: input.tags,
    pinned: input.pinned,
    status: input.status,
    publishedAt:
      input.status === 'published' ? now : input.status === 'scheduled' ? (input.scheduledAt ?? null) : null,
    scheduledAt: input.status === 'scheduled' ? (input.scheduledAt ?? null) : null,
    updatedAt: now,
  }
  if (id) {
    await updateDoc(doc(db, 'posts', id), data)
    invalidateCache()
    return id
  }
  const ref = await addDoc(collection(db, 'posts'), {
    ...data,
    views: 0,
    reactions: { useful: 0, helpful: 0, awesome: 0 },
    createdAt: now,
  })
  invalidateCache()
  return ref.id
}

export async function deletePost(id: string): Promise<void> {
  await deleteDoc(doc(db, 'posts', id))
  const comments = await getDocs(query(collection(db, 'comments'), where('postId', '==', id)))
  await Promise.all(comments.docs.map((d) => deleteDoc(d.ref)))
  invalidateCache()
}

export type BulkAction = 'publish' | 'draft' | 'pin' | 'unpin' | 'delete'

export async function bulkPosts(ids: string[], action: BulkAction): Promise<void> {
  if (action === 'delete') {
    await Promise.all(ids.map((id) => deletePost(id)))
    return
  }
  const patch: Record<string, string | boolean | number | null> = { updatedAt: Date.now() }
  if (action === 'publish') {
    patch.status = 'published'
    patch.publishedAt = Date.now()
  }
  if (action === 'draft') patch.status = 'draft'
  if (action === 'pin') patch.pinned = true
  if (action === 'unpin') patch.pinned = false
  await Promise.all(ids.map((id) => updateDoc(doc(db, 'posts', id), patch)))
  invalidateCache()
}

// --- admin: categories -----------------------------------------------------------------

export async function saveCategory(id: string | null, input: { name: string; description?: string; color?: string }): Promise<void> {
  const data = { name: input.name, slug: slugify(input.name), description: input.description ?? '', color: input.color ?? '', createdAt: Date.now() }
  if (id) await updateDoc(doc(db, 'categories', id), { name: data.name, slug: data.slug, description: data.description, color: data.color })
  else await addDoc(collection(db, 'categories'), data)
  invalidateCache(['categories'])
}

export async function deleteCategory(id: string): Promise<void> {
  await deleteDoc(doc(db, 'categories', id))
  invalidateCache(['categories'])
}

// --- admin: comments & suggestions ---------------------------------------------------------

export async function adminListComments(status?: 'pending' | 'approved' | 'rejected' | 'all'): Promise<BlogComment[]> {
  const constraints = [orderBy('createdAt', 'desc'), limit(100)]
  const snap = await getDocs(
    query(
      collection(db, 'comments'),
      ...(status && status !== 'all' ? [where('status', '==', status)] : []),
      ...constraints,
    ),
  )
  return snap.docs.map(toComment)
}

export async function moderateComment(id: string, status: 'approved' | 'rejected'): Promise<void> {
  await updateDoc(doc(db, 'comments', id), { status })
}

export async function deleteComment(id: string): Promise<void> {
  await deleteDoc(doc(db, 'comments', id))
}

export async function adminListSuggestions(): Promise<Suggestion[]> {
  const snap = await getDocs(query(collection(db, 'suggestions'), orderBy('createdAt', 'desc'), limit(100)))
  return snap.docs.map(toSuggestion)
}

export async function moderateSuggestion(id: string, status: SuggestionStatus): Promise<void> {
  await updateDoc(doc(db, 'suggestions', id), { status })
}

export async function deleteSuggestion(id: string): Promise<void> {
  await deleteDoc(doc(db, 'suggestions', id))
}

// --- admin: settings & backup -----------------------------------------------------------------

export async function saveSettings(settings: SiteSettings): Promise<void> {
  await setDoc(doc(db, 'settings', 'site'), { ...settings, updatedAt: Date.now() }, { merge: true })
  invalidateCache(['settings'])
}

export async function getBackup(): Promise<Record<string, unknown>> {
  const [posts, categories, comments, suggestions, settings] = await Promise.all([
    getDocs(query(collection(db, 'posts'), orderBy('createdAt', 'desc'))),
    getDocs(query(collection(db, 'categories'), orderBy('name', 'asc'))),
    getDocs(query(collection(db, 'comments'), orderBy('createdAt', 'desc'))),
    getDocs(query(collection(db, 'suggestions'), orderBy('createdAt', 'desc'))),
    getDoc(doc(db, 'settings', 'site')),
  ])
  return {
    app: 'fast-tech-blog',
    exportedAt: new Date().toISOString(),
    settings: settings.exists() ? settings.data() : null,
    posts: posts.docs.map((d) => ({ id: d.id, ...d.data() })),
    categories: categories.docs.map((d) => ({ id: d.id, ...d.data() })),
    comments: comments.docs.map((d) => ({ id: d.id, ...d.data() })),
    suggestions: suggestions.docs.map((d) => ({ id: d.id, ...d.data() })),
  }
}
