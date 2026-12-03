import { useEffect, useState } from 'react'
import { getDocs, limit, orderBy, query, collection, where } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { navigate } from '../hooks/useRoute'
import type { Post } from '../types'

interface Topic {
  tag: string
  count: number
}

/** "Popular Topics" as large ranked cards — the most-used tags across published posts. */
export function PopularTopics() {
  const [topics, setTopics] = useState<Topic[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    getDocs(
      query(collection(db, 'posts'), where('status', '==', 'published'), orderBy('views', 'desc'), limit(40)),
    )
      .then((snap) => {
        if (!alive) return
        const counts = new Map<string, number>()
        snap.docs.forEach((d) => {
          const data = d.data() as Partial<Post>
          ;(data.tags ?? []).forEach((tag) => counts.set(tag, (counts.get(tag) ?? 0) + 1))
        })
        setTopics(
          [...counts.entries()]
            .map(([tag, count]) => ({ tag, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 8),
        )
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])

  if (loading) return null
  if (topics.length === 0) return null

  return (
    <section className="popular-topics" aria-label="জনপ্রিয় টপিকসমূহ">
      <div className="popular-head">
        <h2 className="section-title">🔥 জনপ্রিয় টপিকসমূহ</h2>
        <p className="popular-sub">সবচেয়ে বেশি পড়া ট্যাগগুলো — এক ক্লিকে সেই টপিকের সব পোস্ট</p>
      </div>
      <div className="topic-cards">
        {topics.map((t, i) => (
          <button
            key={t.tag}
            type="button"
            className={`topic-card ${i < 3 ? 'topic-top' : ''}`}
            onClick={() => navigate(`#/?q=${encodeURIComponent(t.tag)}`)}
          >
            <span className="topic-card-rank">{String(i + 1).padStart(2, '0')}</span>
            <span className="topic-card-body">
              <span className="topic-card-name">#{t.tag}</span>
              <span className="topic-card-count">{t.count}টি পোস্ট</span>
            </span>
            <span className="topic-card-arrow" aria-hidden="true">→</span>
          </button>
        ))}
      </div>
    </section>
  )
}
