import { useState } from 'react'
import type { Theme } from '../hooks/useTheme'
import type { SiteSettings } from '../types'

// NOTE: there is intentionally NO login button on the public frontend.
// Admin access lives only at the hidden #/admin route.
export function Header({
  settings,
  theme,
  onToggleTheme,
  active,
}: {
  settings: SiteSettings
  theme: Theme
  onToggleTheme: () => void
  active: 'home' | 'saved' | 'suggestions'
}) {
  const [open, setOpen] = useState(false)
  const link = (name: string, href: string, key: string) => (
    <a href={href} className={`nav-link ${active === key ? 'nav-active' : ''}`} onClick={() => setOpen(false)}>
      {name}
    </a>
  )
  return (
    <header className="site-header glass">
      <div className="container header-inner">
        <a href="#/" className="brand">
          <span className="brand-mark">⚡</span>
          <span className="brand-text">
            <strong>{settings.blogName}</strong>
            <small>{settings.tagline}</small>
          </span>
        </a>
        <nav className={`main-nav ${open ? 'nav-open' : ''}`} aria-label="প্রধান মেনু">
          {link('🏠 হোম', '#/', 'home')}
          {link('🔖 সেভ করা', '#/saved', 'saved')}
          {link('💡 সাজেশন', '#/suggestions', 'suggestions')}
        </nav>
        <div className="header-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'ডার্ক থিম চালু করুন' : 'লাইট থিম চালু করুন'}
            title={theme === 'light' ? 'ডার্ক থিম' : 'লাইট থিম'}
          >
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
          <button
            type="button"
            className="icon-btn menu-btn"
            onClick={() => setOpen((o) => !o)}
            aria-label="মেনু খুলুন"
            aria-expanded={open}
          >
            ☰
          </button>
        </div>
      </div>
    </header>
  )
}
