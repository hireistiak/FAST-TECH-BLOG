import { useCallback, useEffect, useMemo, useState } from 'react'
import { getSiteSettings, getSiteStats, listCategories, listPublishedPosts, searchPosts, type PostPage, type SiteStats } from '../lib/firestore'
import { Header } from '../components/Header'
import { AuthorAvatar } from '../components/AuthorAvatar'
import { Hero } from '../components/Hero'
import { PostCard } from '../components/PostCard'
import { CategorySection } from '../components/CategorySection'
import { PopularTopics } from '../components/PopularTopics'
import { SuggestionBoard } from '../components/SuggestionBoard'
import { EmptyState, Spinner } from '../components/Feedback'
import { showToast } from '../components/Toast'
import type { Category, Post, SiteSettings } from '../types'
import type { QueryDocumentSnapshot, DocumentData } from 'firebase/firestore'

function hashQuery(): string {
  const match = /[?&]q=([^&]*)/.exec(window.location.hash)
  return match ? decodeURIComponent(match[1]) : ''
}

export function HomePage({ theme, onToggleTheme }: { theme: 'light' | 'dark'; onToggleTheme: () => void }) {
  const [settings, setSettings] = useState<SiteSettings | null>(null)
  const [stats, setStats] = useState<SiteStats | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [activeCategory, setActiveCategory] = useState<string>('all')
  const [page, setPage] = useState<PostPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [searchTerm, setSearchTerm] = useState(() => hashQuery())
  const [searchResults, setSearchResults] = useState<Post[] | null>(null)
  const [searching, setSearching] = useState(false)

  // Initial load: settings, stats, categories, first page of posts.
  useEffect(() => {
    let alive = true
    Promise.all([getSiteSettings(), getSiteStats(), listCategories()])
      .then(([s, st, cats]) => {
        if (!alive) return
        setSettings(s)
        setStats(st)
        setCategories(cats)
      })
      .catch(() => showToast('সাইট লোড করা যায়নি', 'error'))
    listPublishedPosts()
      .then((p) => {
        if (alive) setPage(p)
      })
      .catch(() => showToast('পোস্ট লোড করা যায়নি', 'error'))
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])

  // Category filter: reload the first page for that category.
  const onCategory = useCallback((id: string) => {
    setActiveCategory(id)
    setSearchTerm('')
    setSearchResults(null)
    setLoading(true)
    listPublishedPosts({ categoryId: id === 'all' ? undefined : id })
      .then(setPage)
      .catch(() => showToast('পোস্ট লোড করা যায়নি', 'error'))
      .finally(() => setLoading(false))
  }, [])

  // Instant search (debounced).
  useEffect(() => {
    if (!searchTerm.trim()) {
      setSearchResults(null)
      return
    }
    setSearching(true)
    const timer = window.setTimeout(() => {
      searchPosts(searchTerm)
        .then(setSearchResults)
        .catch(() => showToast('খোঁজা যায়নি', 'error'))
        .finally(() => setSearching(false))
    }, 350)
    return () => window.clearTimeout(timer)
  }, [searchTerm])

  const loadMore = async () => {
    if (!page?.lastDoc || !page.hasMore) return
    setLoadingMore(true)
    try {
      const next = await listPublishedPosts({
        categoryId: activeCategory === 'all' ? undefined : activeCategory,
        after: page.lastDoc as QueryDocumentSnapshot<DocumentData>,
      })
      setPage((prev) => (prev ? { posts: [...prev.posts, ...next.posts], lastDoc: next.lastDoc, hasMore: next.hasMore } : next))
    } catch {
      showToast('আরও পোস্ট লোড করা যায়নি', 'error')
    } finally {
      setLoadingMore(false)
    }
  }

  // Group the loaded posts by category for the per-category sections.
  const grouped = useMemo(() => {
    if (!page) return []
    const byId = new Map<string, Post[]>()
    page.posts.forEach((p) => {
      const list = byId.get(p.categoryId) ?? []
      list.push(p)
      byId.set(p.categoryId, list)
    })
    return categories
      .filter((c) => byId.has(c.id))
      .map((c) => ({ category: c, posts: byId.get(c.id) as Post[] }))
  }, [page, categories])

  const featured = useMemo(() => page?.posts.filter((p) => p.pinned).slice(0, 3) ?? [], [page])
  const isSearching = searchTerm.trim().length > 0
  const fallbackSettings: SiteSettings = {
    blogName: 'ফাস্ট টেক ব্লগ',
    tagline: 'টিপস, ট্রিকস ও অভিজ্ঞতার গল্প',
    about: '',
    socials: { facebook: '', youtube: '', instagram: '', twitter: '', linkedin: '', github: '' },
  }

  return (
    <div className="page">
      <Header settings={settings ?? fallbackSettings} theme={theme} onToggleTheme={onToggleTheme} active="home" />
      <Hero settings={settings ?? fallbackSettings} stats={stats} onSearch={setSearchTerm} />
      <main className="container">
        {/* Category filter pills — dynamic, driven by Firestore categories. */}
        <div className="filter-bar" role="tablist" aria-label="ক্যাটাগরি ফিল্টার">
          <button
            type="button"
            className={`filter-pill ${activeCategory === 'all' ? 'pill-active' : ''}`}
            onClick={() => onCategory('all')}
          >
            সবগুলো
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`filter-pill ${activeCategory === c.id ? 'pill-active' : ''}`}
              onClick={() => onCategory(c.id)}
            >
              {c.name}
            </button>
          ))}
        </div>

        {isSearching ? (
          <section className="search-results">
            <h2 className="section-title small">🔍 “{searchTerm}” এর ফলাফল</h2>
            {searching ? (
              <Spinner />
            ) : searchResults && searchResults.length > 0 ? (
              <div className="post-grid">
                {searchResults.map((p) => (
                  <PostCard key={p.id} post={p} />
                ))}
              </div>
            ) : (
              <EmptyState title="কিছু খুঁজে পাওয়া যায়নি" hint="অন্য শব্দ দিয়ে চেষ্টা করুন" icon="🔍" />
            )}
          </section>
        ) : loading ? (
          <Spinner label="পোস্ট লোড হচ্ছে…" />
        ) : !page || page.posts.length === 0 ? (
          <EmptyState title="এখনো কোনো পোস্ট প্রকাশিত হয়নি" hint="অ্যাডমিন শীঘ্রই প্রথম পোস্ট লিখবেন" icon="📝" />
        ) : (
          <>
            {featured.length > 0 && activeCategory === 'all' ? (
              <section className="featured-section" aria-label="ফিচার্ড পোস্ট">
                <h2 className="section-title">সম্পাদকের পছন্দ</h2>
                <div className="featured-lead">
                  <PostCard key={featured[0].id} post={featured[0]} />
                </div>
                {featured.length > 1 ? (
                  <div className="post-grid featured-grid">
                    {featured.slice(1).map((p) => (
                      <PostCard key={p.id} post={p} />
                    ))}
                  </div>
                ) : null}
              </section>
            ) : null}

            <PopularTopics />

            <div className="home-layout">
              <div className="home-main">
                {activeCategory === 'all'
                  ? grouped.map(({ category, posts }, i) => (
                      <CategorySection key={category.id} category={category} posts={posts} index={i} onViewAll={onCategory} />
                    ))
                  : (
                    <section className="category-section">
                      <div className="post-grid">
                        {page.posts.map((p) => (
                          <PostCard key={p.id} post={p} />
                        ))}
                      </div>
                    </section>
                  )}
                {page.hasMore ? (
                  <div className="load-more-wrap">
                    <button type="button" className="btn btn-primary btn-lg" onClick={loadMore} disabled={loadingMore}>
                      {loadingMore ? 'লোড হচ্ছে…' : 'আরও পোস্ট দেখুন ↓'}
                    </button>
                  </div>
                ) : null}
              </div>
              <aside className="home-side">
                <SuggestionBoard compact limit={4} />
              </aside>
            </div>
          </>
        )}
      </main>
      <SiteFooter settings={settings ?? fallbackSettings} />
    </div>
  )
}

export function SiteFooter({ settings }: { settings: SiteSettings }) {
  const socials = Object.entries(settings.socials).filter(([, v]) => v)
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-author">
          <AuthorAvatar size={72} />
          <strong>মো: ইসতিয়াক ইসলাম</strong>
          <span className="footer-author-role">লেখক ও সম্পাদক · {settings.blogName}</span>
          <p>{settings.tagline}</p>
          {settings.about ? <p className="footer-about">{settings.about}</p> : null}
        </div>
        <div className="footer-col">
          <h3>দ্রুত লিংক</h3>
          <div className="footer-links">
            <a href="#/">হোম</a>
            <a href="#/saved">সেভ করা পোস্ট</a>
            <a href="#/suggestions">সাজেশন বোর্ড</a>
          </div>
        </div>
        <div className="footer-col">
          <h3>সোশ্যাল</h3>
          <div className="footer-links">
            {socials.length > 0 ? (
              socials.map(([key, url]) => (
                <a key={key} href={url} target="_blank" rel="noopener noreferrer">
                  {key}
                </a>
              ))
            ) : (
              <span className="footer-empty">শীঘ্রই আসছে</span>
            )}
          </div>
        </div>
      </div>
      <p className="footer-copy">
        © {new Date().getFullYear()} {settings.blogName} · মো: ইসতিয়াক ইসলাম · MIT License
      </p>
    </footer>
  )
}
