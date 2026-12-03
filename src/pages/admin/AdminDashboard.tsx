import { useEffect, useState } from 'react'
import { getAdminOverview, getBackup, type AdminOverview } from '../../lib/firestore'
import { AdminLayout } from './AdminLayout'
import { EmptyState, Spinner } from '../../components/Feedback'
import { showToast } from '../../components/Toast'
import { navigate } from '../../hooks/useRoute'
import { formatDate } from '../../lib/utils'

export function AdminDashboard() {
  const [data, setData] = useState<AdminOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [backingUp, setBackingUp] = useState(false)

  useEffect(() => {
    getAdminOverview()
      .then(setData)
      .catch(() => showToast('ড্যাশবোর্ড লোড করা যায়নি', 'error'))
      .finally(() => setLoading(false))
  }, [])

  const onBackup = async () => {
    setBackingUp(true)
    try {
      const backup = await getBackup()
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `fast-tech-blog-backup-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      showToast('ব্যাকআপ ডাউনলোড হয়েছে')
    } catch {
      showToast('ব্যাকআপ নেওয়া যায়নি', 'error')
    } finally {
      setBackingUp(false)
    }
  }

  const pending = data?.pendingComments ?? 0

  return (
    <AdminLayout page="dashboard" title="ড্যাশবোর্ড" badge={pending}>
      {loading || !data ? (
        <Spinner label="ড্যাশবোর্ড লোড হচ্ছে…" />
      ) : (
        <>
          <div className="stat-grid">
            <div className="stat-card glass">
              <span className="stat-icon">📝</span>
              <strong>{data.totalPosts.toLocaleString('bn-BD')}</strong>
              <span>মোট পোস্ট</span>
            </div>
            <div className="stat-card glass">
              <span className="stat-icon">👁</span>
              <strong>{data.totalViews.toLocaleString('bn-BD')}</strong>
              <span>মোট ভিউ</span>
            </div>
            <div className="stat-card glass stat-alert">
              <span className="stat-icon">💬</span>
              <strong>{data.pendingComments.toLocaleString('bn-BD')}</strong>
              <span>পেন্ডিং কমেন্ট</span>
              {data.pendingComments > 0 ? <span className="notify-badge">{data.pendingComments}</span> : null}
            </div>
            <div className="stat-card glass">
              <span className="stat-icon">💡</span>
              <strong>{data.newSuggestions.toLocaleString('bn-BD')}</strong>
              <span>নতুন সাজেশন</span>
            </div>
          </div>

          <div className="dashboard-panels">
            <section className="panel glass">
              <h2>🏆 টপ পারফর্মিং পোস্ট</h2>
              {data.topPosts.length === 0 ? (
                <EmptyState title="এখনো কোনো পোস্ট নেই" hint="প্রথম পোস্ট লিখে শুরু করুন" icon="📝" />
              ) : (
                <ol className="top-posts">
                  {data.topPosts.map((p, i) => (
                    <li key={p.id}>
                      <span className="top-rank">{i + 1}</span>
                      <a href={`#/post/${p.slug}`} target="_blank" rel="noreferrer">
                        {p.title}
                      </a>
                      <span className="top-views">👁 {p.views.toLocaleString('bn-BD')}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <section className="panel glass">
              <h2>⚡ দ্রুত কাজ</h2>
              <div className="quick-actions">
                <button type="button" className="btn btn-primary" onClick={() => navigate('#/admin/editor')}>
                  ✏️ নতুন পোস্ট লিখুন
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => navigate('#/admin/comments')}>
                  💬 পেন্ডিং কমেন্ট দেখুন {pending > 0 ? `(${pending})` : ''}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => navigate('#/admin/suggestions')}>
                  💡 সাজেশন ম্যানেজ করুন
                </button>
                <button type="button" className="btn btn-ghost" onClick={onBackup} disabled={backingUp}>
                  💾 {backingUp ? 'ব্যাকআপ হচ্ছে…' : 'JSON ব্যাকআপ ডাউনলোড'}
                </button>
              </div>
              <p className="panel-note">
                আজকের তারিখ: {formatDate(Date.now())} · ডেটা Firestore-এ সংরক্ষিত থাকে।
              </p>
            </section>
          </div>
        </>
      )}
    </AdminLayout>
  )
}
