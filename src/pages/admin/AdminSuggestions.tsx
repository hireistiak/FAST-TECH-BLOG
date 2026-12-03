import { useEffect, useState } from 'react'
import { adminListSuggestions, deleteSuggestion, moderateSuggestion } from '../../lib/firestore'
import { AdminLayout } from './AdminLayout'
import { EmptyState, Spinner } from '../../components/Feedback'
import { showToast } from '../../components/Toast'
import { formatDateTime } from '../../lib/utils'
import type { Suggestion, SuggestionStatus } from '../../types'

const STATUS_LABEL: Record<SuggestionStatus, string> = {
  open: '🆕 নতুন',
  planned: '🗓 পরিকল্পনায়',
  done: '✅ সম্পন্ন',
  dismissed: '🚫 বাতিল',
}

export function AdminSuggestions() {
  const [items, setItems] = useState<Suggestion[]>([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    adminListSuggestions()
      .then(setItems)
      .catch(() => showToast('সাজেশন লোড করা যায়নি', 'error'))
      .finally(() => setLoading(false))
  }
  useEffect(load, [])

  const onStatus = async (id: string, status: SuggestionStatus) => {
    try {
      await moderateSuggestion(id, status)
      showToast('সাজেশনের স্ট্যাটাস আপডেট হয়েছে')
      load()
    } catch {
      showToast('আপডেট করা যায়নি', 'error')
    }
  }

  const onDelete = async (id: string) => {
    if (!window.confirm('এই সাজেশনটি মুছে ফেলবেন?')) return
    try {
      await deleteSuggestion(id)
      showToast('সাজেশন মুছে ফেলা হয়েছে')
      load()
    } catch {
      showToast('মুছে ফেলা যায়নি', 'error')
    }
  }

  return (
    <AdminLayout page="suggestions" title="সাজেশন ম্যানেজমেন্ট">
      {loading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState title="এখনো কোনো সাজেশন নেই" hint="ভিজিটররা সাজেশন দিলে এখানে দেখা যাবে" icon="💡" />
      ) : (
        <ul className="moderation-list">
          {items.map((s) => (
            <li key={s.id} className="panel glass moderation-item">
              <div className="comment-body">
                <div className="comment-head">
                  <strong>{s.title}</strong>
                  <span>▲ {s.upvotes} আপভোট</span>
                  <span>{formatDateTime(s.createdAt)}</span>
                  <span className={`status-chip status-${s.status}`}>{STATUS_LABEL[s.status]}</span>
                </div>
                {s.description ? <p>{s.description}</p> : null}
                {s.authorName ? <p className="muted">👤 {s.authorName}</p> : null}
              </div>
              <div className="row-actions">
                <select
                  value={s.status}
                  onChange={(e) => onStatus(s.id, e.target.value as SuggestionStatus)}
                  aria-label="সাজেশনের স্ট্যাটাস বদলান"
                >
                  <option value="open">নতুন</option>
                  <option value="planned">পরিকল্পনায়</option>
                  <option value="done">সম্পন্ন</option>
                  <option value="dismissed">বাতিল</option>
                </select>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => onDelete(s.id)}>
                  মুছুন
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </AdminLayout>
  )
}
