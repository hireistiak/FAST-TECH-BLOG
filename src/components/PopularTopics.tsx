import { useEffect, useState } from 'react'
import { getDocs, limit, orderBy, query, collection, where } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { navigate } from '../hooks/useRoute'
import type { Post } from '../types'

interface Topic {
  tag: string
  count: number
}

/** Compact "Popular Topics" — the most-used tags across published posts. */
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
            .slice(0, 10),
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
    <section className="popular-topics glass" aria-label="জনপ্রিয় টপিকসমূহ">
      <h2 className="section-title small">🔥 জনপ্রিয় টপিকসমূহ</h2>
      <ul className="topic-list">
        {topics.map((t, i) => (
          <li key={t.tag}>
            <button type="button" className="topic-item" onClick={() => navigate(`#/?q=${encodeURIComponent(t.tag)}`)}>
              <span className="topic-rank">{i + 1}</span>
              <span className="topic-name">#{t.tag}</span>
              <span className="topic-count">{t.count}টি</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
