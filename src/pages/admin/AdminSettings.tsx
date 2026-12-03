import { useEffect, useState } from 'react'
import { getSiteSettings, saveSettings } from '../../lib/firestore'
import { AdminLayout } from './AdminLayout'
import { Spinner } from '../../components/Feedback'
import { showToast } from '../../components/Toast'
import { updatePassword } from 'firebase/auth'
import { auth } from '../../lib/firebase'
import type { SiteSettings } from '../../types'

const SOCIAL_FIELDS: { key: keyof SiteSettings['socials']; label: string }[] = [
  { key: 'facebook', label: 'Facebook' },
  { key: 'youtube', label: 'YouTube' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'twitter', label: 'X (Twitter)' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'github', label: 'GitHub' },
]

export function AdminSettings() {
  const [settings, setSettings] = useState<SiteSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [pwBusy, setPwBusy] = useState(false)

  useEffect(() => {
    getSiteSettings()
      .then(setSettings)
      .catch(() => showToast('সেটিংস লোড করা যায়নি', 'error'))
      .finally(() => setLoading(false))
  }, [])

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!settings) return
    setSaving(true)
    try {
      await saveSettings(settings)
      showToast('সেটিংস সংরক্ষিত হয়েছে')
    } catch {
      showToast('সংরক্ষণ করা যায়নি', 'error')
    } finally {
      setSaving(false)
    }
  }

  const onPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPassword.length < 6) {
      showToast('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে', 'error')
      return
    }
    if (!auth.currentUser) {
      showToast('আবার লগইন করে চেষ্টা করুন', 'error')
      return
    }
    setPwBusy(true)
    try {
      await updatePassword(auth.currentUser, newPassword)
      setNewPassword('')
      showToast('অ্যাডমিন পাসওয়ার্ড বদলে গেছে')
    } catch {
      showToast('পাসওয়ার্ড বদলানো যায়নি — কিছুক্ষণ আগে লগইন করা থাকতে হয়, আবার লগইন করে চেষ্টা করুন', 'error')
    } finally {
      setPwBusy(false)
    }
  }

  return (
    <AdminLayout page="settings" title="সাইট সেটিংস">
      {loading || !settings ? (
        <Spinner />
      ) : (
        <div className="two-col">
          <form className="panel glass" onSubmit={onSave}>
            <h2>🎨 সাইট কাস্টমাইজ</h2>
            <label>
              ব্লগের নাম *
              <input value={settings.blogName} onChange={(e) => setSettings({ ...settings, blogName: e.target.value })} required />
            </label>
            <label>
              ট্যাগলাইন
              <input value={settings.tagline} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} />
            </label>
            <label>
              অ্যাবাউট
              <textarea value={settings.about} onChange={(e) => setSettings({ ...settings, about: e.target.value })} rows={3} placeholder="ব্লগ সম্পর্কে সংক্ষেপে লিখুন" />
            </label>
            <h3>সোশ্যাল লিংক</h3>
            {SOCIAL_FIELDS.map(({ key, label }) => (
              <label key={key}>
                {label}
                <input
                  value={settings.socials[key]}
                  onChange={(e) => setSettings({ ...settings, socials: { ...settings.socials, [key]: e.target.value } })}
                  placeholder={`https://…/${key}`}
                />
              </label>
            ))}
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'সংরক্ষণ হচ্ছে…' : 'সেটিংস সংরক্ষণ করুন'}
            </button>
          </form>

          <form className="panel glass" onSubmit={onPassword}>
            <h2>🔐 অ্যাডমিন পাসওয়ার্ড বদলান</h2>
            <p className="muted">
              এটি আপনার Firebase Authentication অ্যাকাউন্টের পাসওয়ার্ড বদলাবে।
            </p>
            <label>
              নতুন পাসওয়ার্ড
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="কমপক্ষে ৬ অক্ষর"
                autoComplete="new-password"
              />
            </label>
            <button type="submit" className="btn btn-ghost" disabled={pwBusy}>
              {pwBusy ? 'বদলানো হচ্ছে…' : 'পাসওয়ার্ড বদলান'}
            </button>
          </form>
        </div>
      )}
    </AdminLayout>
  )
}
