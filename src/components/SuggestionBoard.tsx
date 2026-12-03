import { useEffect, useState } from 'react'
import { addSuggestion, listSuggestions, upvoteSuggestion } from '../lib/firestore'
import { hasUpvotedSuggestion, isHoneypotFilled, isOnCooldown, markSubmitted, markUpvotedSuggestion, remainingCooldownSeconds } from '../lib/utils'
import { showToast } from './Toast'
import { EmptyState, Spinner } from './Feedback'
import type { Suggestion } from '../types'

/**
 * Compact Community Request Board. `compact` renders the teaser used on
 * the home page; the full page uses the same component with a form beside it.
 */
export function SuggestionBoard({ compact = false, limit = 5 }: { compact?: boolean; limit?: number }) {
  const [items, setItems] = useState<Suggestion[]>([])
  const [loading, setLoading] = useState(true)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [authorName, setAuthorName] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const load = () => {
    setLoading(true)
    listSuggestions()
      .then((all) => setItems(all.slice(0, limit)))
      .catch(() => showToast('সাজেশন লোড করা যায়নি', 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [limit])

  const onUpvote = async (item: Suggestion) => {
    if (hasUpvotedSuggestion(item.id)) {
      showToast('আপনি ইতিমধ্যে আপভোট দিয়েছেন', 'info')
      return
    }
    try {
      await upvoteSuggestion(item.id)
      markUpvotedSuggestion(item.id)
      setItems((prev) => prev.map((s) => (s.id === item.id ? { ...s, upvotes: s.upvotes + 1 } : s)))
    } catch {
      showToast('আপভোট দেওয়া যায়নি', 'error')
    }
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isHoneypotFilled(honeypot)) return // bot — silently drop
    if (isOnCooldown()) {
      showToast(`অনুগ্রহ করে ${remainingCooldownSeconds()} সেকেন্ড পর আবার চেষ্টা করুন`, 'error')
      return
    }
    if (title.trim().length < 3) {
      showToast('একটি ছোট শিরোনাম লিখুন', 'error')
      return
    }
    setSubmitting(true)
    try {
      await addSuggestion({ title: title.trim(), description: description.trim(), authorName: authorName.trim() || 'অজ্ঞাত' })
      markSubmitted()
      setTitle('')
      setDescription('')
      setAuthorName('')
      showToast('আপনার সাজেশন জমা হয়েছে — ধন্যবাদ!')
      load()
    } catch {
      showToast('সাজেশন জমা দেওয়া যায়নি', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className={`suggestion-board ${compact ? 'compact' : ''}`} aria-label="কমিউনিটি রিকোয়েস্ট বোর্ড">
      <div className="section-head">
        <h2 className="section-title small">💡 কমিউনিটি রিকোয়েস্ট বোর্ড</h2>
        <span className="count-pill">{items.length}টি সাজেশন</span>
      </div>

      {loading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState title="এখনো কোনো সাজেশন নেই" hint="প্রথম সাজেশনটি আপনিই দিন!" icon="💡" />
      ) : (
        <ul className="suggestion-list">
          {items.map((item) => (
            <li key={item.id} className="suggestion-row">
              <div className="suggestion-main">
                <strong>{item.title}</strong>
                {item.description ? <p>{item.description}</p> : null}
                <span className="suggestion-meta">
                  {item.authorName ? `👤 ${item.authorName} · ` : ''}
                  {item.status === 'planned' ? '🗓 পরিকল্পনায়' : item.status === 'done' ? '✅ সম্পন্ন' : '🆕 নতুন'}
                </span>
              </div>
              <button
                type="button"
                className={`upvote-btn ${hasUpvotedSuggestion(item.id) ? 'voted' : ''}`}
                onClick={() => onUpvote(item)}
                aria-label={`${item.title} আপভোট করুন`}
              >
                ▲<span>{item.upvotes}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {!compact ? (
        <form className="suggestion-form glass" onSubmit={onSubmit}>
          <h3>নতুন টপিক সাজেস্ট করুন</h3>
          <label>
            শিরোনাম *
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="যেমন: ক্যানভা দিয়ে থাম্বনেইল বানানো" required />
          </label>
          <label>
            বিস্তারিত
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="কী শিখতে চান, সংক্ষেপে লিখুন" />
          </label>
          <label>
            আপনার নাম
            <input value={authorName} onChange={(e) => setAuthorName(e.target.value)} placeholder="নাম (ঐচ্ছিক)" />
          </label>
          {/* Honeypot — hidden from humans, bots fill it. */}
          <input
            type="text"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="honeypot"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
          />
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'জমা হচ্ছে…' : 'সাজেশন জমা দিন'}
          </button>
          <p className="form-note">স্প্যাম রোধে পরপর দুটি সাজেশনের মধ্যে ৩০ সেকেন্ড বিরতি প্রয়োজন।</p>
        </form>
      ) : (
        <a href="#/suggestions" className="btn btn-ghost board-more">
          সব সাজেশন দেখুন →
        </a>
      )}
    </section>
  )
}
