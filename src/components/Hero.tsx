import { useState } from 'react'
import { navigate } from '../hooks/useRoute'
import type { SiteSettings } from '../types'
import type { SiteStats as Stats } from '../lib/firestore'

/**
 * Editorial masthead — big serif blog title, tagline, Bengali date line,
 * centred search bar, and the stats as a quiet row under a hairline rule.
 * No tag row under the search.
 */
export function Hero({
  settings,
  stats,
  onSearch,
}: {
  settings: SiteSettings
  stats: Stats | null
  onSearch: (term: string) => void
}) {
  const [term, setTerm] = useState('')
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    onSearch(term)
  }
  const dateline = new Date().toLocaleDateString('bn-BD', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  return (
    <section className="hero">
      <div className="container hero-inner">
        <p className="hero-dateline">{dateline} · ঢাকা, বাংলাদেশ</p>
        <span className="hero-eyebrow">✦ বাংলা টেক ব্লগ</span>
        <h1 className="hero-title">{settings.blogName}</h1>
        <p className="hero-tagline">{settings.tagline}</p>
        <form className="hero-search" onSubmit={submit} role="search">
          <span className="search-icon" aria-hidden="true">🔍</span>
          <input
            type="search"
            value={term}
            onChange={(e) => {
              setTerm(e.target.value)
              onSearch(e.target.value)
            }}
            placeholder="পোস্ট খুঁজুন… যেমন: ফেসবুক টিপস"
            aria-label="পোস্ট খুঁজুন"
          />
          <button type="submit" className="btn btn-primary">খুঁজুন</button>
        </form>
        <div className="hero-actions">
          <button type="button" className="btn btn-ghost" onClick={() => navigate('#/suggestions')}>
            💡 টপিক সাজেস্ট করুন
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => navigate('#/saved')}>
            🔖 সেভ করা পোস্ট
          </button>
        </div>
        <div className="hero-stats" aria-label="সাইট পরিসংখ্যান">
          <div className="stat-tile">
            <strong>{stats ? stats.totalPosts.toLocaleString('bn-BD') : '—'}</strong>
            <span>পোস্ট</span>
          </div>
          <div className="stat-tile">
            <strong>{stats ? stats.totalCategories.toLocaleString('bn-BD') : '—'}</strong>
            <span>ক্যাটাগরি</span>
          </div>
          <div className="stat-tile">
            <strong>{stats ? stats.totalSuggestions.toLocaleString('bn-BD') : '—'}</strong>
            <span>সাজেশন</span>
          </div>
          <div className="stat-tile">
            <strong>{stats ? stats.totalViews.toLocaleString('bn-BD') : '—'}</strong>
            <span>মোট ভিউ</span>
          </div>
        </div>
      </div>
    </section>
  )
}
