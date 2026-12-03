import { useEffect, useState } from 'react'
import { adminListComments, deleteComment, moderateComment } from '../../lib/firestore'
import { AdminLayout } from './AdminLayout'
import { EmptyState, Spinner } from '../../components/Feedback'
import { showToast } from '../../components/Toast'
import { formatDateTime } from '../../lib/utils'
import type { BlogComment } from '../../types'

type Filter = 'pending' | 'approved' | 'rejected' | 'all'

export function AdminComments() {
  const [comments, setComments] = useState<BlogComment[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<Filter>('pending')

  const load = () => {
    setLoading(true)
    adminListComments(filter)
      .then(setComments)
      .catch(() => showToast('কমেন্ট লোড করা যায়নি', 'error'))
      .finally(() => setLoading(false))
  }
  useEffect(load, [filter])

  const onModerate = async (id: string, status: 'approved' | 'rejected') => {
    try {
      await moderateComment(id, status)
      showToast(status === 'approved' ? 'কমেন্ট অনুমোদিত হয়েছে' : 'কমেন্ট প্রত্যাখ্যান করা হয়েছে')
      load()
    } catch {
      showToast('আপডেট করা যায়নি', 'error')
    }
  }

  const onDelete = async (id: string) => {
    if (!window.confirm('এই কমেন্টটি মুছে ফেলবেন?')) return
    try {
      await deleteComment(id)
      showToast('কমেন্ট মুছে ফেলা হয়েছে')
      load()
    } catch {
      showToast('মুছে ফেলা যায়নি', 'error')
    }
  }

  return (
    <AdminLayout page="comments" title="কমেন্ট মডারেশন">
      <div className="admin-toolbar glass">
        {(['pending', 'approved', 'rejected', 'all'] as Filter[]).map((f) => (
          <button
            key={f}
            type="button"
            className={`filter-pill ${filter === f ? 'pill-active' : ''}`}
            onClick={() => setFilter(f)}
          >
            {f === 'pending' ? '⏳ পেন্ডিং' : f === 'approved' ? '✅ অনুমোদিত' : f === 'rejected' ? '🚫 প্রত্যাখ্যাত' : 'সবগুলো'}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner />
      ) : comments.length === 0 ? (
        <EmptyState title="এই তালিকায় কোনো কমেন্ট নেই" hint="নতুন মন্তব্য এলে এখানে দেখা যাবে" icon="💬" />
      ) : (
        <ul className="moderation-list">
          {comments.map((c) => (
            <li key={c.id} className="panel glass moderation-item">
              <div className="comment-body">
                <div className="comment-head">
                  <strong>{c.authorName}</strong>
                  <span>{formatDateTime(c.createdAt)}</span>
                  <span className={`status-chip status-${c.status}`}>
                    {c.status === 'pending' ? 'পেন্ডিং' : c.status === 'approved' ? 'অনুমোদিত' : 'প্রত্যাখ্যাত'}
                  </span>
                </div>
                <p>{c.text}</p>
                <p className="muted">
                  পোস্ট: <a href={`#/post/${c.postSlug ?? ''}`} target="_blank" rel="noreferrer">{c.postSlug ?? c.postId}</a>
                </p>
              </div>
              <div className="row-actions">
                {c.status !== 'approved' ? (
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => onModerate(c.id, 'approved')}>
                    ✅ অনুমোদন
                  </button>
                ) : null}
                {c.status !== 'rejected' ? (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => onModerate(c.id, 'rejected')}>
                    🚫 প্রত্যাখ্যান
                  </button>
                ) : null}
                <button type="button" className="btn btn-danger btn-sm" onClick={() => onDelete(c.id)}>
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
