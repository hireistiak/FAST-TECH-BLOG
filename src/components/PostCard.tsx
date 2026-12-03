import { useState } from 'react'
import { formatDate, isBookmarked, readingMinutes, toggleBookmark } from '../lib/utils'
import { showToast } from './Toast'
import type { Post } from '../types'

export function PostCard({ post }: { post: Post }) {
  const [saved, setSaved] = useState(() => isBookmarked(post.slug))

  const onBookmark = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const next = toggleBookmark(post.slug)
    setSaved(next)
    showToast(next ? 'সেভ করা পোস্টে যোগ হয়েছে' : 'সেভ করা পোস্ট থেকে সরানো হয়েছে', 'info')
  }

  return (
    <article className="post-card">
      <a href={`#/post/${post.slug}`} className="post-card-link">
        {post.thumbnailUrl ? (
          <div className="post-thumb">
            <img src={post.thumbnailUrl} alt="" loading="lazy" />
            {post.pinned ? <span className="pin-badge">📌 পিন করা</span> : null}
          </div>
        ) : null}
        <div className="post-card-body">
          <div className="post-meta-row">
            <span className="category-chip">{post.categoryName || 'সাধারণ'}</span>
            <span className="post-date">{formatDate(post.publishedAt)}</span>
          </div>
          <h3 className="post-title">{post.title}</h3>
          <p className="post-excerpt">{post.excerpt}</p>
          <div className="post-card-footer">
            <span>⏱ {readingMinutes(post.content)} মিনিট</span>
            <span>👁 {post.views.toLocaleString('bn-BD')}</span>
            <span>🔥 {post.reactions.awesome + post.reactions.helpful + post.reactions.useful}</span>
          </div>
        </div>
      </a>
      <button
        type="button"
        className={`bookmark-btn ${saved ? 'bookmarked' : ''}`}
        onClick={onBookmark}
        aria-label={saved ? 'বুকমার্ক সরান' : 'বুকমার্ক করুন'}
        title={saved ? 'সেভ করা আছে' : 'সেভ করুন'}
      >
        {saved ? '★' : '☆'}
      </button>
    </article>
  )
}
