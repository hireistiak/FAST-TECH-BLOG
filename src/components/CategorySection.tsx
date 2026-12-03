import type { Category, Post } from '../types'
import { PostCard } from './PostCard'

export function CategorySection({ category, posts }: { category: Category; posts: Post[] }) {
  if (posts.length === 0) return null
  return (
    <section className="category-section" aria-label={category.name}>
      <div className="section-head">
        <h2 className="section-title">
          <span className="section-dot" style={{ background: category.color || 'var(--accent)' }} />
          {category.name}
        </h2>
        <span className="section-count">{posts.length}টি পোস্ট</span>
      </div>
      <div className="post-grid">
        {posts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>
    </section>
  )
}
