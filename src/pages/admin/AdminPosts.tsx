import { useEffect, useState } from 'react'
import { adminListPosts, bulkPosts, deletePost, type BulkAction } from '../../lib/firestore'
import { AdminLayout } from './AdminLayout'
import { EmptyState, Spinner } from '../../components/Feedback'
import { showToast } from '../../components/Toast'
import { navigate } from '../../hooks/useRoute'
import { formatDate } from '../../lib/utils'
import type { Post, PostStatus } from '../../types'

const STATUS_LABEL: Record<PostStatus, string> = {
  published: '✅ প্রকাশিত',
  draft: '📝 ড্রাফট',
  scheduled: '🗓 শিডিউল',
}

export function AdminPosts() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState<PostStatus | 'all'>('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())

  const load = () => {
    setLoading(true)
    adminListPosts({ status, search })
      .then(setPosts)
      .catch(() => showToast('পোস্ট লোড করা যায়নি', 'error'))
      .finally(() => setLoading(false))
  }
  useEffect(load, [status])

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault()
    load()
  }

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAll = () => {
    setSelected((prev) => (prev.size === posts.length ? new Set() : new Set(posts.map((p) => p.id))))
  }

  const onBulk = async (action: BulkAction) => {
    if (selected.size === 0) return
    if (action === 'delete' && !window.confirm(`${selected.size}টি পোস্ট মুছে ফেলবেন?`)) return
    try {
      await bulkPosts([...selected], action)
      showToast('বাল্ক অ্যাকশন সম্পন্ন হয়েছে')
      setSelected(new Set())
      load()
    } catch {
      showToast('বাল্ক অ্যাকশন ব্যর্থ হয়েছে', 'error')
    }
  }

  const onDelete = async (id: string, title: string) => {
    if (!window.confirm(`"${title}" মুছে ফেলবেন?`)) return
    try {
      await deletePost(id)
      showToast('পোস্ট মুছে ফেলা হয়েছে')
      load()
    } catch {
      showToast('মুছে ফেলা যায়নি', 'error')
    }
  }

  return (
    <AdminLayout page="posts" title="পোস্টসমূহ">
      <div className="admin-toolbar glass">
        <form onSubmit={onSearch} className="admin-search">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="শিরোনাম খুঁজুন…" aria-label="পোস্ট খুঁজুন" />
          <button type="submit" className="btn btn-primary">খুঁজুন</button>
        </form>
        <select value={status} onChange={(e) => setStatus(e.target.value as PostStatus | 'all')} aria-label="স্ট্যাটাস ফিল্টার">
          <option value="all">সব স্ট্যাটাস</option>
          <option value="published">প্রকাশিত</option>
          <option value="draft">ড্রাফট</option>
          <option value="scheduled">শিডিউল</option>
        </select>
        <button type="button" className="btn btn-primary" onClick={() => navigate('#/admin/editor')}>
          ✏️ নতুন পোস্ট
        </button>
      </div>

      {selected.size > 0 ? (
        <div className="bulk-bar glass">
          <span>{selected.size}টি নির্বাচিত</span>
          <button type="button" className="btn btn-ghost" onClick={() => onBulk('publish')}>প্রকাশ করুন</button>
          <button type="button" className="btn btn-ghost" onClick={() => onBulk('draft')}>ড্রাফট করুন</button>
          <button type="button" className="btn btn-ghost" onClick={() => onBulk('pin')}>পিন করুন</button>
          <button type="button" className="btn btn-ghost" onClick={() => onBulk('unpin')}>আনপিন</button>
          <button type="button" className="btn btn-danger" onClick={() => onBulk('delete')}>মুছুন</button>
        </div>
      ) : null}

      {loading ? (
        <Spinner />
      ) : posts.length === 0 ? (
        <EmptyState title="কোনো পোস্ট নেই" hint="নতুন পোস্ট লিখে শুরু করুন" icon="📝" />
      ) : (
        <div className="admin-table-wrap glass">
          <table className="admin-table">
            <thead>
              <tr>
                <th>
                  <input type="checkbox" checked={selected.size === posts.length && posts.length > 0} onChange={toggleAll} aria-label="সব নির্বাচন করুন" />
                </th>
                <th>শিরোনাম</th>
                <th>ক্যাটাগরি</th>
                <th>স্ট্যাটাস</th>
                <th>ভিউ</th>
                <th>তারিখ</th>
                <th>অ্যাকশন</th>
              </tr>
            </thead>
            <tbody>
              {posts.map((p) => (
                <tr key={p.id}>
                  <td>
                    <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggleSelect(p.id)} aria-label={`${p.title} নির্বাচন করুন`} />
                  </td>
                  <td>
                    <strong>{p.title}</strong>
                    {p.pinned ? <span className="pin-badge small">📌 পিন</span> : null}
                    <br />
                    <small className="muted">/{p.slug}</small>
                  </td>
                  <td>{p.categoryName || '—'}</td>
                  <td>{STATUS_LABEL[p.status]}</td>
                  <td>{p.views.toLocaleString('bn-BD')}</td>
                  <td>{formatDate(p.publishedAt ?? p.createdAt)}</td>
                  <td className="row-actions">
                    <a href={`#/post/${p.slug}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">দেখুন</a>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate(`#/admin/editor/${p.id}`)}>এডিট</button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => onDelete(p.id, p.title)}>মুছুন</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  )
}
