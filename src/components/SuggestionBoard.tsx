import { useEffect, useState } from 'react'
import { addSuggestion, listSuggestions, upvoteSuggestion } from '../lib/firestore'
import { hasUpvotedSuggestion, isHoneypotFilled, isOnCooldown, markSubmitted, markUpvotedSuggestion, remainingCooldownSeconds } from '../lib/utils'
import { showToast } from './Toast'
import { EmptyState, Spinner } from './Feedback'
import type { Suggestion } from '../types'

/**
 * Community Request Board — redesigned: a terracotta-gradient hero with totals,
 * a gradient-headed suggestion form, and roomy suggestion rows.
 * `compact` renders the teaser used on the home page sidebar.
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

  const total = items.length
  const planned = items.filter((i) => i.status === 'planned').length
  const done = items.filter((i) => i.status === 'done').length

  const form = (
    <form className="suggestion-form" onSubmit={onSubmit}>
      <div className="suggestion-form-head">
        <h3>💡 নতুন টপিক সাজেস্ট করুন</h3>
        <p>কোন টপিকে পরের পোস্ট চান? আপনার আইডিয়াটি লিখুন।</p>
      </div>
      <div className="suggestion-form-body">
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
        <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
          {submitting ? 'জমা হচ্ছে…' : 'সাজেশন জমা দিন'}
        </button>
        <p className="form-note">স্প্যাম রোধে পরপর দুটি সাজেশনের মধ্যে ৩০ সেকেন্ড বিরতি প্রয়োজন।</p>
      </div>
    </form>
  )

  const list = loading ? (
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
  )

  if (compact) {
    return (
      <section className="suggestion-board compact" aria-label="কমিউনিটি রিকোয়েস্ট বোর্ড">
        <div className="board-hero board-hero-small">
          <h2>💡 কমিউনিটি রিকোয়েস্ট বোর্ড</h2>
          <p>আপনার চাওয়া টপিকেই পরের পোস্ট</p>
        </div>
        <div className="board-body">{list}</div>
        <a href="#/suggestions" className="btn btn-ghost board-more">
          সব সাজেশন দেখুন →
        </a>
      </section>
    )
  }

  return (
    <section className="suggestion-board" aria-label="কমিউনিটি রিকোয়েস্ট বোর্ড">
      <div className="board-hero">
        <div>
          <h2>💡 কমিউনিটি রিকোয়েস্ট বোর্ড</h2>
          <p>কোন টপিকে পরের পোস্ট চান? সাজেশন দিন — অন্যদের সাজেশনে আপভোটও দিতে পারবেন।</p>
        </div>
        <div className="board-totals" aria-label="সাজেশন পরিসংখ্যান">
          <div className="board-total">
            <strong>{total}</strong>
            <span>মোট সাজেশন</span>
          </div>
          <div className="board-total">
            <strong>{planned}</strong>
            <span>পরিকল্পনায়</span>
          </div>
          <div className="board-total">
            <strong>{done}</strong>
            <span>সম্পন্ন</span>
          </div>
        </div>
      </div>
      <div className="board-layout">
        <div className="board-list-wrap">{list}</div>
        {form}
      </div>
    </section>
  )
}
