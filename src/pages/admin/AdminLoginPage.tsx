import { useState } from 'react'
import { loginAdmin } from '../../hooks/useAuth'
import { navigate } from '../../hooks/useRoute'
import { showToast } from '../../components/Toast'

/**
 * Admin login — reachable ONLY at the hidden #/admin route.
 * There is no sample account and no sample-login text anywhere in the app.
 * The admin account must already exist in Firebase Authentication
 * (Firebase console → Authentication → Users).
 */
export function AdminLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await loginAdmin(email.trim(), password)
      showToast('স্বাগতম, অ্যাডমিন!')
      navigate('#/admin/dashboard')
    } catch (err) {
      const code = (err as { code?: string }).code ?? ''
      setError(
        code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password'
          ? 'ইমেইল বা পাসওয়ার্ড ভুল, অথবা এই অ্যাডমিন অ্যাকাউন্টটি Firebase Authentication-এ নেই। Firebase console → Authentication → Users থেকে অ্যাডমিন ইউজার বানান।'
          : code === 'auth/too-many-requests'
            ? 'অনেকবার ভুল চেষ্টা হয়েছে — কিছুক্ষণ পর আবার চেষ্টা করুন।'
            : 'লগইন করা যায়নি। ইমেইল ও পাসওয়ার্ড যাচাই করে আবার চেষ্টা করুন।',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="admin-login-page">
      <form className="admin-login-card glass" onSubmit={onSubmit}>
        <div className="login-mark">🔐</div>
        <h1>অ্যাডমিন লগইন</h1>
        <p className="login-hint">
          শুধুমাত্র অ্যাডমিনের জন্য। অ্যাডমিন অ্যাকাউন্টটি Firebase
          Authentication-এ আগে থেকে তৈরি থাকতে হবে।
        </p>
        <label>
          ইমেইল
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@example.com" required autoComplete="username" />
        </label>
        <label>
          পাসওয়ার্ড
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required autoComplete="current-password" />
        </label>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
          {busy ? 'লগইন হচ্ছে…' : 'লগইন করুন'}
        </button>
        <a href="#/" className="login-back">
          ← সাইটে ফিরুন
        </a>
      </form>
    </div>
  )
}
