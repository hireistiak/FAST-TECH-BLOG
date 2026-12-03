import type { ReactNode } from 'react'
import { logoutAdmin } from '../../hooks/useAuth'
import { navigate } from '../../hooks/useRoute'
import { showToast } from '../../components/Toast'

const NAV = [
  { page: 'dashboard', label: '📊 ড্যাশবোর্ড', hash: '#/admin/dashboard' },
  { page: 'posts', label: '📝 পোস্টসমূহ', hash: '#/admin/posts' },
  { page: 'editor', label: '✏️ নতুন পোস্ট', hash: '#/admin/editor' },
  { page: 'categories', label: '🗂 ক্যাটাগরি', hash: '#/admin/categories' },
  { page: 'comments', label: '💬 কমেন্ট', hash: '#/admin/comments' },
  { page: 'suggestions', label: '💡 সাজেশন', hash: '#/admin/suggestions' },
  { page: 'settings', label: '⚙️ সেটিংস', hash: '#/admin/settings' },
]

export function AdminLayout({
  page,
  title,
  badge,
  children,
}: {
  page: string
  title: string
  badge?: number
  children: ReactNode
}) {
  const onLogout = async () => {
    await logoutAdmin()
    showToast('লগআউট হয়েছে', 'info')
    navigate('#/')
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar" aria-label="অ্যাডমিন মেনু">
        <a href="#/admin/dashboard" className="admin-brand">
          <span className="brand-mark">⚡</span>
          <span>
            <strong>অ্যাডমিন</strong>
            <small>ফাস্ট টেক ব্লগ</small>
          </span>
        </a>
        <nav className="admin-nav">
          {NAV.map((item) => (
            <a
              key={item.page}
              href={item.hash}
              className={`admin-nav-link ${page === item.page ? 'nav-active' : ''}`}
            >
              {item.label}
              {item.page === 'comments' && badge !== undefined && badge > 0 ? (
                <span className="nav-badge">{badge}</span>
              ) : null}
            </a>
          ))}
        </nav>
        <div className="admin-side-foot">
          <a href="#/" className="admin-nav-link">🌐 সাইট দেখুন</a>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar glass">
          <h1 className="admin-title">{title}</h1>
          <div className="admin-top-actions">
            <button type="button" className="btn btn-ghost" onClick={() => navigate('#/admin/settings')}>
              🎨 সাইট কাস্টমাইজ
            </button>
            <a href="#/" className="btn btn-ghost">
              🌐 সাইট দেখুন
            </a>
            <button type="button" className="btn btn-danger-outline" onClick={onLogout}>
              🚪 লগআউট
            </button>
          </div>
        </header>
        <main className="admin-content">{children}</main>
      </div>
    </div>
  )
}
