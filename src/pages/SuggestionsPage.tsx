import { useEffect, useState } from 'react'
import { getSiteSettings } from '../lib/firestore'
import { Header } from '../components/Header'
import { SuggestionBoard } from '../components/SuggestionBoard'
import { SiteFooter } from './HomePage'
import type { SiteSettings } from '../types'

export function SuggestionsPage({ theme, onToggleTheme }: { theme: 'light' | 'dark'; onToggleTheme: () => void }) {
  const [settings, setSettings] = useState<SiteSettings | null>(null)
  useEffect(() => {
    getSiteSettings().then(setSettings)
  }, [])

  const fallbackSettings: SiteSettings = {
    blogName: 'ফাস্ট টেক ব্লগ',
    tagline: 'টিপস, ট্রিকস ও অভিজ্ঞতার গল্প',
    about: '',
    socials: { facebook: '', youtube: '', instagram: '', twitter: '', linkedin: '', github: '' },
  }

  return (
    <div className="page">
      <Header settings={settings ?? fallbackSettings} theme={theme} onToggleTheme={onToggleTheme} active="suggestions" />
      <main className="container suggestions-page">
        <h1 className="page-title">💡 সাজেশন বোর্ড</h1>
        <p className="page-sub">কোন টপিকে পরের পোস্ট চান? সাজেশন দিন — অন্যদের সাজেশনে আপভোটও দিতে পারবেন।</p>
        <div className="suggestions-layout">
          <SuggestionBoard limit={30} />
        </div>
      </main>
      <SiteFooter settings={settings ?? fallbackSettings} />
    </div>
  )
}
