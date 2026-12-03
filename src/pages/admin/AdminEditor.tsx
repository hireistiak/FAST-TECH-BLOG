import { useEffect, useRef, useState } from 'react'
import { getPostById, listCategories, savePost } from '../../lib/firestore'
import { slugify } from '../../lib/utils'
import { AdminLayout } from './AdminLayout'
import { showToast } from '../../components/Toast'
import { Spinner } from '../../components/Feedback'
import { navigate } from '../../hooks/useRoute'
import type { Category, PostStatus } from '../../types'

const DRAFT_KEY = 'ftb-editor-draft'

/** Markdown editor with auto slug, autosave and Publish / Draft / Scheduled. */
export function AdminEditor({ postId }: { postId?: string }) {
  const [loading, setLoading] = useState(Boolean(postId))
  const [categories, setCategories] = useState<Category[]>([])
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [categoryId, setCategoryId] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [content, setContent] = useState('')
  const [thumbnailUrl, setThumbnailUrl] = useState('')
  const [seoDescription, setSeoDescription] = useState('')
  const [tagsText, setTagsText] = useState('')
  const [pinned, setPinned] = useState(false)
  const [status, setStatus] = useState<PostStatus>('draft')
  const [scheduledAt, setScheduledAt] = useState('')
  const [saving, setSaving] = useState(false)
  const [lastSaved, setLastSaved] = useState<string>('')
  const [currentId, setCurrentId] = useState<string | null>(postId ?? null)
  const autosaveTimer = useRef<number | undefined>(undefined)

  // Load categories + (when editing) the existing post.
  useEffect(() => {
    listCategories().then((cats) => {
      setCategories(cats)
      if (cats.length > 0) setCategoryId((prev) => prev || cats[0].id)
    })
    if (!postId) {
      // Restore an unsaved draft from this browser.
      try {
        const raw = localStorage.getItem(DRAFT_KEY)
        if (raw) {
          const d = JSON.parse(raw) as Record<string, string>
          setTitle(d.title ?? '')
          setSlug(d.slug ?? '')
          setExcerpt(d.excerpt ?? '')
          setContent(d.content ?? '')
          setThumbnailUrl(d.thumbnailUrl ?? '')
          setSeoDescription(d.seoDescription ?? '')
          setTagsText(d.tagsText ?? '')
        }
      } catch {
        /* ignore corrupt draft */
      }
      return
    }
    getPostById(postId)
      .then((p) => {
        if (!p) {
          showToast('পোস্টটি খুঁজে পাওয়া যায়নি', 'error')
          navigate('#/admin/posts')
          return
        }
        setTitle(p.title)
        setSlug(p.slug)
        setSlugTouched(true)
        setCategoryId(p.categoryId)
        setExcerpt(p.excerpt)
        setContent(p.content)
        setThumbnailUrl(p.thumbnailUrl ?? '')
        setSeoDescription(p.seoDescription ?? '')
        setTagsText(p.tags.join(', '))
        setPinned(p.pinned)
        setStatus(p.status)
        if (p.scheduledAt) setScheduledAt(new Date(p.scheduledAt).toISOString().slice(0, 16))
      })
      .catch(() => showToast('পোস্ট লোড করা যায়নি', 'error'))
      .finally(() => setLoading(false))
  }, [postId])

  // Draft autosave (local, every keystroke debounced 1.5s).
  useEffect(() => {
    if (currentId) return // editing an existing post — saved via the buttons
    window.clearTimeout(autosaveTimer.current)
    autosaveTimer.current = window.setTimeout(() => {
      if (title || content) {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ title, slug, excerpt, content, thumbnailUrl, seoDescription, tagsText }))
        setLastSaved(`ড্রাফট অটো-সেভ হয়েছে ${new Date().toLocaleTimeString('bn-BD')}`)
      }
    }, 1500)
    return () => window.clearTimeout(autosaveTimer.current)
  }, [title, slug, excerpt, content, thumbnailUrl, seoDescription, tagsText, currentId])

  const onTitleChange = (value: string) => {
    setTitle(value)
    if (!slugTouched) setSlug(slugify(value))
  }

  const onSave = async (nextStatus: PostStatus) => {
    if (title.trim().length < 3) {
      showToast('শিরোনাম লিখুন', 'error')
      return
    }
    if (!categoryId) {
      showToast('একটি ক্যাটাগরি নির্বাচন করুন', 'error')
      return
    }
    if (content.trim().length < 10) {
      showToast('পোস্টের লেখা খুব ছোট', 'error')
      return
    }
    if (nextStatus === 'scheduled' && !scheduledAt) {
      showToast('শিডিউলের তারিখ ও সময় দিন', 'error')
      return
    }
    setSaving(true)
    try {
      const id = await savePost(currentId, {
        title: title.trim(),
        slug: slug.trim(),
        categoryId,
        excerpt: excerpt.trim() || content.replace(/[#>*`]/g, '').slice(0, 160),
        content,
        thumbnailUrl: thumbnailUrl.trim(),
        seoDescription: seoDescription.trim(),
        tags: tagsText.split(',').map((t) => t.trim()).filter(Boolean),
        pinned,
        status: nextStatus,
        scheduledAt: nextStatus === 'scheduled' ? new Date(scheduledAt).getTime() : null,
      })
      setCurrentId(id)
      localStorage.removeItem(DRAFT_KEY)
      showToast(nextStatus === 'published' ? 'পোস্ট প্রকাশিত হয়েছে!' : nextStatus === 'scheduled' ? 'পোস্ট শিডিউল হয়েছে' : 'ড্রাফট সংরক্ষিত হয়েছে')
      navigate('#/admin/posts')
    } catch {
      showToast('সংরক্ষণ করা যায়নি', 'error')
    } finally {
      setSaving(false)
    }
  }

  const insertAtCursor = (before: string, after = '') => {
    const el = document.getElementById('editor-content') as HTMLTextAreaElement | null
    if (!el) {
      setContent((c) => `${c}${before}${after}`)
      return
    }
    const start = el.selectionStart
    const end = el.selectionEnd
    const selected = el.value.slice(start, end) || 'লেখা'
    const next = el.value.slice(0, start) + before + selected + after + el.value.slice(end)
    setContent(next)
    window.setTimeout(() => {
      el.focus()
      el.setSelectionRange(start + before.length, start + before.length + selected.length)
    }, 0)
  }

  if (loading) {
    return (
      <AdminLayout page="editor" title="পোস্ট এডিটর">
        <Spinner />
      </AdminLayout>
    )
  }

  return (
    <AdminLayout page="editor" title={postId ? 'পোস্ট এডিট করুন' : 'নতুন পোস্ট লিখুন'}>
      <div className="editor-layout">
        <div className="editor-main glass">
          <label>
            শিরোনাম *
            <input value={title} onChange={(e) => onTitleChange(e.target.value)} placeholder="আকর্ষণীয় শিরোনাম লিখুন" />
          </label>
          <label>
            URL Slug (অটো-জেনারেট হয়)
            <input
              value={slug}
              onChange={(e) => {
                setSlug(slugify(e.target.value))
                setSlugTouched(true)
              }}
              placeholder="auto-generated-slug"
            />
            <small className="muted">ঠিকানা হবে: /post/{slug || 'your-slug'}</small>
          </label>
          <label>
            সংক্ষিপ্ত বিবরণ
            <textarea value={excerpt} onChange={(e) => setExcerpt(e.target.value)} rows={2} placeholder="পোস্টের সংক্ষিপ্ত বিবরণ (খালি থাকলে লেখা থেকে নেওয়া হবে)" />
          </label>

          <div className="md-toolbar" role="toolbar" aria-label="ফরম্যাটিং">
            <button type="button" onClick={() => insertAtCursor('## ', '')}>H2</button>
            <button type="button" onClick={() => insertAtCursor('### ', '')}>H3</button>
            <button type="button" onClick={() => insertAtCursor('**', '**')}><b>B</b></button>
            <button type="button" onClick={() => insertAtCursor('*', '*')}><i>I</i></button>
            <button type="button" onClick={() => insertAtCursor('`', '`')}>Code</button>
            <button type="button" onClick={() => insertAtCursor('```\n', '\n```')}>Code Block</button>
            <button type="button" onClick={() => insertAtCursor('- ', '')}>• List</button>
            <button type="button" onClick={() => insertAtCursor('[', '](https://)')}>Link</button>
          </div>
          <label>
            লেখা (Markdown) *
            <textarea
              id="editor-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={18}
              placeholder={'## ভূমিকা\n\nএখানে আপনার পোস্ট লিখুন…\n\n```js\nconsole.log("hello")\n```'}
            />
          </label>
          {lastSaved ? <p className="autosave-note">💾 {lastSaved}</p> : null}
        </div>

        <aside className="editor-side">
          <div className="panel glass">
            <h3>প্রকাশনা</h3>
            <label>
              স্ট্যাটাস
              <select value={status} onChange={(e) => setStatus(e.target.value as PostStatus)}>
                <option value="draft">ড্রাফট</option>
                <option value="published">প্রকাশিত</option>
                <option value="scheduled">শিডিউল</option>
              </select>
            </label>
            {status === 'scheduled' ? (
              <label>
                প্রকাশের তারিখ ও সময়
                <input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} />
              </label>
            ) : null}
            <label className="check-row">
              <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
              📌 Pin to Top (ফিচার্ড)
            </label>
            <div className="editor-actions">
              <button type="button" className="btn btn-primary" onClick={() => onSave('published')} disabled={saving}>
                🚀 প্রকাশ করুন
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => onSave('draft')} disabled={saving}>
                💾 ড্রাফট সংরক্ষণ
              </button>
              {status === 'scheduled' ? (
                <button type="button" className="btn btn-ghost" onClick={() => onSave('scheduled')} disabled={saving}>
                  🗓 শিডিউল করুন
                </button>
              ) : null}
            </div>
          </div>

          <div className="panel glass">
            <h3>বিভাগ ও SEO</h3>
            <label>
              ক্যাটাগরি *
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                {categories.length === 0 ? <option value="">ক্যাটাগরি নেই — আগে বানান</option> : null}
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
            <label>
              থাম্বনেইল ইমেজ URL
              <input value={thumbnailUrl} onChange={(e) => setThumbnailUrl(e.target.value)} placeholder="https://…/cover.jpg" />
            </label>
            {thumbnailUrl ? <img src={thumbnailUrl} alt="থাম্বনেইল প্রিভিউ" className="thumb-preview" /> : null}
            <label>
              SEO Meta Description
              <textarea value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} rows={2} maxLength={160} placeholder="সার্চ রেজাল্টে দেখানোর বিবরণ (১৬০ অক্ষর)" />
            </label>
            <label>
              Tags (কমা দিয়ে আলাদা করুন)
              <input value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="টিপস, ফেসবুক, টিউটোরিয়াল" />
            </label>
          </div>
        </aside>
      </div>
    </AdminLayout>
  )
}
