import { useEffect, useMemo, useRef, useState } from 'react'
import { getPostBySlug, getPrevNextPosts, getRelatedPosts, incrementView } from '../lib/firestore'
import { extractToc, renderMarkdown } from '../lib/markdown'
import { formatDate, isBookmarked, readingMinutes, toggleBookmark } from '../lib/utils'
import { useFontSize } from '../hooks/useFontSize'
import { AuthorAvatar } from '../components/AuthorAvatar'
import { Header } from '../components/Header'
import { ReadingProgress } from '../components/ReadingProgress'
import { TableOfContents } from '../components/TableOfContents'
import { Reactions } from '../components/Reactions'
import { ShareButtons } from '../components/ShareButtons'
import { CommentSection } from '../components/CommentSection'
import { PostCard } from '../components/PostCard'
import { EmptyState, Spinner } from '../components/Feedback'
import { showToast } from '../components/Toast'
import { getSiteSettings } from '../lib/firestore'
import { SiteFooter } from './HomePage'
import type { Post, SiteSettings } from '../types'

export function ArticlePage({ slug, theme, onToggleTheme }: { slug: string; theme: 'light' | 'dark'; onToggleTheme: () => void }) {
  const [settings, setSettings] = useState<SiteSettings | null>(null)
  const [post, setPost] = useState<Post | null>(null)
  const [related, setRelated] = useState<Post[]>([])
  const [prev, setPrev] = useState<Post | null>(null)
  const [next, setNext] = useState<Post | null>(null)
  const [loading, setLoading] = useState(true)
  const [saved, setSaved] = useState(false)
  const { size, percent, increase, decrease, min, max } = useFontSize()
  const bodyRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let alive = true
    setLoading(true)
    getSiteSettings().then((s) => {
      if (alive) setSettings(s)
    })
    getPostBySlug(slug)
      .then(async (p) => {
        if (!alive) return
        setPost(p)
        if (p) {
          setSaved(isBookmarked(p.slug))
          incrementView(p.id)
          const [rel, nav] = await Promise.all([getRelatedPosts(p), getPrevNextPosts(p)])
          if (!alive) return
          setRelated(rel)
          setPrev(nav.prev)
          setNext(nav.next)
        }
      })
      .catch(() => showToast('পোস্ট লোড করা যায়নি', 'error'))
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [slug])

  const toc = useMemo(() => (post ? extractToc(post.content) : []), [post])
  const html = useMemo(() => (post ? renderMarkdown(post.content) : ''), [post])

  // One-click copy buttons on every rendered code block.
  useEffect(() => {
    const root = bodyRef.current
    if (!root) return
    const blocks = root.querySelectorAll<HTMLElement>('.code-block')
    const cleanups: (() => void)[] = []
    blocks.forEach((block) => {
      const code = block.querySelector('code')
      if (!code) return
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'copy-code-btn'
      btn.textContent = '📋 Copy'
      btn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(code.innerText)
          btn.textContent = '✓ Copied!'
          window.setTimeout(() => {
            btn.textContent = '📋 Copy'
          }, 1500)
        } catch {
          showToast('কপি করা যায়নি', 'error')
        }
      })
      block.appendChild(btn)
      cleanups.push(() => btn.remove())
    })
    return () => cleanups.forEach((fn) => fn())
  }, [html])

  const fallbackSettings: SiteSettings = {
    blogName: 'ফাস্ট টেক ব্লগ',
    tagline: 'টিপস, ট্রিকস ও অভিজ্ঞতার গল্প',
    about: '',
    socials: { facebook: '', youtube: '', instagram: '', twitter: '', linkedin: '', github: '' },
  }

  if (loading) {
    return (
      <div className="page">
        <Header settings={settings ?? fallbackSettings} theme={theme} onToggleTheme={onToggleTheme} active="home" />
        <main className="container">
          <Spinner label="পোস্ট লোড হচ্ছে…" />
        </main>
      </div>
    )
  }

  if (!post) {
    return (
      <div className="page">
        <Header settings={settings ?? fallbackSettings} theme={theme} onToggleTheme={onToggleTheme} active="home" />
        <main className="container">
          <EmptyState title="পোস্টটি খুঁজে পাওয়া যায়নি" hint="এটি মুছে ফেলা হয়েছে অথবা এখনো প্রকাশিত হয়নি" icon="🔍" />
          <p style={{ textAlign: 'center' }}>
            <a href="#/" className="btn btn-primary">← হোমে ফিরুন</a>
          </p>
        </main>
      </div>
    )
  }

  const onBookmark = () => {
    const nextState = toggleBookmark(post.slug)
    setSaved(nextState)
    showToast(nextState ? 'সেভ করা পোস্টে যোগ হয়েছে' : 'সেভ করা পোস্ট থেকে সরানো হয়েছে', 'info')
  }

  return (
    <div className="page">
      <ReadingProgress />
      <Header settings={settings ?? fallbackSettings} theme={theme} onToggleTheme={onToggleTheme} active="home" />

      {/*
        Article top bar — deliberately NOT sticky: it scrolls away with the
        page so it never blocks reading. (position: static in CSS.)
      */}
      <div className="article-topbar">
        <div className="container article-topbar-inner">
          <a href="#/" className="back-btn">← সব পোস্ট</a>
          <div className="font-controls" role="group" aria-label="ফন্ট সাইজ বদলান">
            <span className="font-label">ফন্ট</span>
            <button type="button" className="font-btn" onClick={decrease} disabled={size <= min} aria-label="ফন্ট ছোট করুন">
              A−
            </button>
            <span className="font-size-value" aria-live="polite">
              {percent}% · {size}px
            </span>
            <button type="button" className="font-btn" onClick={increase} disabled={size >= max} aria-label="ফন্ট বড় করুন">
              A+
            </button>
          </div>
        </div>
      </div>

      <main className="container article-layout">
        <article className="article-main">
          {post.thumbnailUrl ? (
            <img src={post.thumbnailUrl} alt="" className="article-cover" />
          ) : null}
          <div className="article-head">
            <span className="category-chip">{post.categoryName || 'সাধারণ'}</span>
            {post.pinned ? <span className="pin-badge">📌 পিন করা</span> : null}
            <h1 className="article-title">{post.title}</h1>
            <p className="article-author">
              <AuthorAvatar size={40} />
              <span>
                <strong>মো: ইসতিয়াক ইসলাম</strong>
                <small>লেখক · ফাস্ট টেক ব্লগ</small>
              </span>
            </p>
            <p className="article-meta">
              📅 {formatDate(post.publishedAt)} · ⏱ {readingMinutes(post.content)} মিনিট পড়া · 👁 {post.views.toLocaleString('bn-BD')} ভিউ
            </p>
            {post.tags.length > 0 ? (
              <div className="tag-row">
                {post.tags.map((t) => (
                  <span key={t} className="tag">#{t}</span>
                ))}
              </div>
            ) : null}
            <div className="article-actions">
              <button type="button" className={`btn ${saved ? 'btn-primary' : 'btn-ghost'}`} onClick={onBookmark}>
                {saved ? '★ সেভ করা আছে' : '☆ সেভ করুন'}
              </button>
              <ShareButtons title={post.title} url={`${window.location.origin}${window.location.pathname}#/post/${post.slug}`} />
            </div>
          </div>

          {/* Font size is applied inline — the controls really change it. */}
          <div
            ref={bodyRef}
            className="article-body"
            style={{ fontSize: `${size}px` }}
            dangerouslySetInnerHTML={{ __html: html }}
          />

          <Reactions post={post} />

          <section className="author-card" aria-label="লেখক সম্পর্কে">
            <AuthorAvatar size={76} />
            <div>
              <h2>মো: ইসতিয়াক ইসলাম</h2>
              <p>
                টেক টিপস, ট্রিকস আর দৈনন্দিন কাজের সহজ সমাধান নিয়ে লিখি। নতুন কিছু শিখলেই সেটা
                সহজ বাংলায় সবার সাথে শেয়ার করাই এই ব্লগের উদ্দেশ্য।
              </p>
              <a href="#/" className="btn btn-ghost btn-sm">
                লেখকের সব পোস্ট →
              </a>
            </div>
          </section>

          <CommentSection postId={post.id} postSlug={post.slug} />

          <nav className="prev-next" aria-label="আগের / পরের পোস্ট">
            {prev ? (
              <a href={`#/post/${prev.slug}`} className="prev-next-card">
                <span>← আগের পোস্ট</span>
                <strong>{prev.title}</strong>
              </a>
            ) : (
              <span />
            )}
            {next ? (
              <a href={`#/post/${next.slug}`} className="prev-next-card next">
                <span>পরের পোস্ট →</span>
                <strong>{next.title}</strong>
              </a>
            ) : null}
          </nav>

          {related.length > 0 ? (
            <section className="related-section">
              <h2 className="section-title small">📚 সম্পর্কিত পোস্ট</h2>
              <div className="post-grid">
                {related.map((p) => (
                  <PostCard key={p.id} post={p} />
                ))}
              </div>
            </section>
          ) : null}
        </article>

        <aside className="article-side">
          <TableOfContents items={toc} />
        </aside>
      </main>
      <SiteFooter settings={settings ?? fallbackSettings} />
    </div>
  )
}
