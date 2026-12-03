import { useEffect, useState } from 'react'
import { addComment, listApprovedComments } from '../lib/firestore'
import { isHoneypotFilled, isOnCooldown, markSubmitted, remainingCooldownSeconds } from '../lib/utils'
import { showToast } from './Toast'
import { EmptyState, Spinner } from './Feedback'
import { formatDateTime } from '../lib/utils'
import type { BlogComment } from '../types'

export function CommentSection({ postId, postSlug }: { postId: string; postSlug: string }) {
  const [comments, setComments] = useState<BlogComment[]>([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const load = () => {
    setLoading(true)
    listApprovedComments(postId)
      .then(setComments)
      .catch(() => showToast('মন্তব্য লোড করা যায়নি', 'error'))
      .finally(() => setLoading(false))
  }
  useEffect(load, [postId])

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isHoneypotFilled(honeypot)) return // bot — silently drop
    if (isOnCooldown()) {
      showToast(`অনুগ্রহ করে ${remainingCooldownSeconds()} সেকেন্ড পর আবার চেষ্টা করুন`, 'error')
      return
    }
    if (name.trim().length < 2 || text.trim().length < 2) {
      showToast('নাম ও মন্তব্য লিখুন', 'error')
      return
    }
    setSubmitting(true)
    try {
      await addComment({ postId, postSlug, authorName: name.trim(), text: text.trim() })
      markSubmitted()
      setName('')
      setText('')
      showToast('মন্তব্য জমা হয়েছে — অ্যাডমিন অনুমোদনের পর দেখা যাবে')
    } catch {
      showToast('মন্তব্য জমা দেওয়া যায়নি', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="comment-section" aria-label="মন্তব্য">
      <h2 className="section-title small">💬 মন্তব্য ({comments.length})</h2>
      {loading ? (
        <Spinner />
      ) : comments.length === 0 ? (
        <EmptyState title="এখনো কোনো মন্তব্য নেই" hint="প্রথম মন্তব্যটি আপনিই করুন!" icon="💬" />
      ) : (
        <ul className="comment-list">
          {comments.map((c) => (
            <li key={c.id} className="comment-item glass">
              <div className="comment-avatar">{c.authorName.charAt(0).toUpperCase()}</div>
              <div className="comment-body">
                <div className="comment-head">
                  <strong>{c.authorName}</strong>
                  <span>{formatDateTime(c.createdAt)}</span>
                </div>
                <p>{c.text}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form className="comment-form glass" onSubmit={onSubmit}>
        <h3>মন্তব্য লিখুন</h3>
        <label>
          আপনার নাম *
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="নাম লিখুন" required />
        </label>
        <label>
          মন্তব্য *
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder="আপনার মতামত লিখুন…" required />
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
          {submitting ? 'জমা হচ্ছে…' : 'মন্তব্য জমা দিন'}
        </button>
        <p className="form-note">মন্তব্য অ্যাডমিনের অনুমোদনের পর প্রকাশিত হবে। স্প্যাম রোধে ৩০ সেকেন্ড কুলডাউন রয়েছে।</p>
      </form>
    </section>
  )
}
