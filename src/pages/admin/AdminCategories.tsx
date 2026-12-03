import { useEffect, useState } from 'react'
import { deleteCategory, listCategories, saveCategory } from '../../lib/firestore'
import { AdminLayout } from './AdminLayout'
import { EmptyState, Spinner } from '../../components/Feedback'
import { showToast } from '../../components/Toast'
import type { Category } from '../../types'

const PALETTE = ['#2563eb', '#d97706', '#059669', '#dc2626', '#7c3aed', '#db2777', '#0891b2']

export function AdminCategories() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [color, setColor] = useState(PALETTE[0])
  const [editing, setEditing] = useState<Category | null>(null)
  const [saving, setSaving] = useState(false)

  const load = () => {
    setLoading(true)
    listCategories()
      .then(setCategories)
      .catch(() => showToast('ক্যাটাগরি লোড করা যায়নি', 'error'))
      .finally(() => setLoading(false))
  }
  useEffect(load, [])

  const resetForm = () => {
    setName('')
    setDescription('')
    setColor(PALETTE[0])
    setEditing(null)
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (name.trim().length < 2) {
      showToast('ক্যাটাগরির নাম লিখুন', 'error')
      return
    }
    setSaving(true)
    try {
      await saveCategory(editing?.id ?? null, { name: name.trim(), description: description.trim(), color })
      showToast(editing ? 'ক্যাটাগরি আপডেট হয়েছে' : 'নতুন ক্যাটাগরি যোগ হয়েছে')
      resetForm()
      load()
    } catch {
      showToast('সংরক্ষণ করা যায়নি', 'error')
    } finally {
      setSaving(false)
    }
  }

  const onEdit = (c: Category) => {
    setEditing(c)
    setName(c.name)
    setDescription(c.description ?? '')
    setColor(c.color ?? PALETTE[0])
  }

  const onDelete = async (c: Category) => {
    if (!window.confirm(`"${c.name}" ক্যাটাগরি মুছে ফেলবেন? এর পোস্টগুলো থেকে যাবে, শুধু ক্যাটাগরিহীন হবে।`)) return
    try {
      await deleteCategory(c.id)
      showToast('ক্যাটাগরি মুছে ফেলা হয়েছে')
      load()
    } catch {
      showToast('মুছে ফেলা যায়নি', 'error')
    }
  }

  return (
    <AdminLayout page="categories" title="ক্যাটাগরি ম্যানেজমেন্ট">
      <div className="two-col">
        <form className="panel glass" onSubmit={onSubmit}>
          <h2>{editing ? 'ক্যাটাগরি এডিট করুন' : 'নতুন ক্যাটাগরি যোগ করুন'}</h2>
          <label>
            নাম *
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="যেমন: টিপস ও ট্রিকস" required />
          </label>
          <label>
            বিবরণ
            <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="সংক্ষিপ্ত বিবরণ (ঐচ্ছিক)" />
          </label>
          <label>
            রঙ
            <span className="color-row">
              {PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`color-swatch ${color === c ? 'swatch-active' : ''}`}
                  style={{ background: c }}
                  onClick={() => setColor(c)}
                  aria-label={`রঙ ${c}`}
                />
              ))}
            </span>
          </label>
          <div className="form-row">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'সংরক্ষণ হচ্ছে…' : editing ? 'আপডেট করুন' : 'যোগ করুন'}
            </button>
            {editing ? (
              <button type="button" className="btn btn-ghost" onClick={resetForm}>
                বাতিল
              </button>
            ) : null}
          </div>
        </form>

        <div className="panel glass">
          <h2>সব ক্যাটাগরি ({categories.length})</h2>
          {loading ? (
            <Spinner />
          ) : categories.length === 0 ? (
            <EmptyState title="এখনো কোনো ক্যাটাগরি নেই" hint="পাশের ফর্ম থেকে প্রথমটি বানান" icon="🗂" />
          ) : (
            <ul className="category-admin-list">
              {categories.map((c) => (
                <li key={c.id}>
                  <span className="section-dot" style={{ background: c.color || 'var(--accent)' }} />
                  <div>
                    <strong>{c.name}</strong>
                    {c.description ? <p className="muted">{c.description}</p> : null}
                  </div>
                  <span className="row-actions">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => onEdit(c)}>এডিট</button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => onDelete(c)}>মুছুন</button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </AdminLayout>
  )
}
