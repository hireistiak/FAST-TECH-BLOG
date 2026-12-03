import { useEffect, useState } from 'react'
import { getSiteSettings } from '../lib/firestore'
import { getBookmarks } from '../lib/utils'
import { getDocs, query, collection, where } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { Header } from '../components/Header'
import { PostCard } from '../components/PostCard'
import { EmptyState, Spinner } from '../components/Feedback'
import { SiteFooter } from './HomePage'
import type { Post, SiteSettings } from '../types'

export function SavedPage({ theme, onToggleTheme }: { theme: 'light' | 'dark'; onToggleTheme: () => void }) {
  const [settings, setSettings] = useState<SiteSettings | null>(null)
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getSiteSettings().then(setSettings)
    const slugs = getBookmarks()
    if (slugs.length === 0) {
      setLoading(false)
      return
    }
    // Firestore `in` supports up to 10 values per query — chunk if needed.
    const chunks: string[][] = []
    for (let i = 0; i < slugs.length; i += 10) chunks.push(slugs.slice(i, i + 10))
    Promise.all(
      chunks.map((chunk) =>
        getDocs(query(collection(db, 'posts'), where('slug', 'in', chunk), where('status', '==', 'published'))),
      ),
    )
      .then((snaps) => {
        const found = snaps.flatMap((s) =>
          s.docs.map((d) => {
            const data = d.data()
            return {
              id: d.id,
              title: data.title ?? '',
              slug: data.slug ?? '',
              categoryId: data.categoryId ?? '',
              categoryName: data.categoryName ?? '',
              excerpt: data.excerpt ?? '',
              content: data.content ?? '',
              thumbnailUrl: data.thumbnailUrl ?? '',
              seoDescription: data.seoDescription ?? '',
              tags: Array.isArray(data.tags) ? data.tags : [],
              pinned: Boolean(data.pinned),
              status: data.status,
              views: Number(data.views ?? 0),
              reactions: {
                useful: Number(data.reactions?.useful ?? 0),
                helpful: Number(data.reactions?.helpful ?? 0),
                awesome: Number(data.reactions?.awesome ?? 0),
              },
              publishedAt: data.publishedAt ?? null,
              scheduledAt: data.scheduledAt ?? null,
              createdAt: Number(data.createdAt ?? 0),
              updatedAt: Number(data.updatedAt ?? 0),
            } as Post
          }),
        )
        // Keep the user's bookmark order.
        setPosts(found.sort((a, b) => slugs.indexOf(a.slug) - slugs.indexOf(b.slug)))
      })
      .catch(() => undefined)
      .finally(() => setLoading(false))
  }, [])

  const fallbackSettings: SiteSettings = {
    blogName: 'ফাস্ট টেক ব্লগ',
    tagline: 'টিপস, ট্রিকস ও অভিজ্ঞতার গল্প',
    about: '',
    socials: { facebook: '', youtube: '', instagram: '', twitter: '', linkedin: '', github: '' },
  }

  return (
    <div className="page">
      <Header settings={settings ?? fallbackSettings} theme={theme} onToggleTheme={onToggleTheme} active="saved" />
      <main className="container">
        <h1 className="page-title">🔖 সেভ করা পোস্ট</h1>
        <p className="page-sub">আপনার ব্রাউজারে সেভ করা পোস্টগুলো — লগইন ছাড়াই এখানে থাকবে।</p>
        {loading ? (
          <Spinner />
        ) : posts.length === 0 ? (
          <EmptyState title="এখনো কিছু সেভ করা হয়নি" hint="কোনো পোস্টের ☆ বোতামে ক্লিক করলেই এখানে জমা হবে" icon="🔖" />
        ) : (
          <div className="post-grid">
            {posts.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        )}
      </main>
      <SiteFooter settings={settings ?? fallbackSettings} />
    </div>
  )
}
