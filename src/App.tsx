import { useEffect, useState } from 'react'
import { useRoute } from './hooks/useRoute'
import { useTheme } from './hooks/useTheme'
import { useAuth } from './hooks/useAuth'
import { HomePage } from './pages/HomePage'
import { ArticlePage } from './pages/ArticlePage'
import { SavedPage } from './pages/SavedPage'
import { SuggestionsPage } from './pages/SuggestionsPage'
import { AdminLoginPage } from './pages/admin/AdminLoginPage'
import { AdminDashboard } from './pages/admin/AdminDashboard'
import { AdminPosts } from './pages/admin/AdminPosts'
import { AdminEditor } from './pages/admin/AdminEditor'
import { AdminCategories } from './pages/admin/AdminCategories'
import { AdminComments } from './pages/admin/AdminComments'
import { AdminSuggestions } from './pages/admin/AdminSuggestions'
import { AdminSettings } from './pages/admin/AdminSettings'
import { ToastHost } from './components/Toast'
import { Spinner } from './components/Feedback'

function BackToTop() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 500)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  if (!visible) return null
  return (
    <button
      type="button"
      className="back-to-top"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="উপরে যান"
      title="উপরে যান"
    >
      <span className="back-to-top-icon" aria-hidden="true">↑</span>
      <span className="back-to-top-label">উপরে যান</span>
    </button>
  )
}

function AdminArea({ page, id }: { page: string; id?: string }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="page">
        <main className="container">
          <Spinner label="যাচাই করা হচ্ছে…" />
        </main>
      </div>
    )
  }
  // Hidden route, no public sign-up: only a Firebase Auth session may enter.
  if (!user) return <AdminLoginPage />
  switch (page) {
    case 'posts':
      return <AdminPosts />
    case 'editor':
      return <AdminEditor postId={id} />
    case 'categories':
      return <AdminCategories />
    case 'comments':
      return <AdminComments />
    case 'suggestions':
      return <AdminSuggestions />
    case 'settings':
      return <AdminSettings />
    case 'dashboard':
    default:
      return <AdminDashboard />
  }
}

export default function App() {
  const route = useRoute()
  const { theme, toggle } = useTheme()

  return (
    <div className="app">
      {route.name === 'home' ? (
        <HomePage theme={theme} onToggleTheme={toggle} />
      ) : route.name === 'post' ? (
        <ArticlePage slug={route.slug} theme={theme} onToggleTheme={toggle} />
      ) : route.name === 'saved' ? (
        <SavedPage theme={theme} onToggleTheme={toggle} />
      ) : route.name === 'suggestions' ? (
        <SuggestionsPage theme={theme} onToggleTheme={toggle} />
      ) : (
        <AdminArea page={route.page} id={route.id} />
      )}
      <BackToTop />
      <ToastHost />
    </div>
  )
}
