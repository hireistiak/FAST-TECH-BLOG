import { useRef } from 'react'
import type { Category, Post } from '../types'
import { PostCard } from './PostCard'

/**
 * One category as its own section: a bold header band on top (big left-side
 * category header, post count, left/right rail arrows and a "view all" link)
 * with a horizontal snap-scroll rail of post cards below it.
 * Posts arrive already ordered — pinned first, then latest first.
 */
export function CategorySection({
  category,
  posts,
  onViewAll,
}: {
  category: Category
  posts: Post[]
  onViewAll?: (categoryId: string) => void
}) {
  const railRef = useRef<HTMLDivElement>(null)
  if (posts.length === 0) return null

  const scrollRail = (dir: 1 | -1) => {
    const rail = railRef.current
    if (!rail) return
    rail.scrollBy({ left: dir * Math.min(rail.clientWidth * 0.85, 720), behavior: 'smooth' })
  }

  return (
    <section className="category-section" aria-label={category.name}>
      <div
        className="category-band"
        style={{ ['--cat-color' as string]: category.color || '#0284c7' }}
      >
        <div className="category-band-lead">
          <span className="category-band-bar" aria-hidden="true" />
          <div>
            <h2 className="category-band-title">{category.name}</h2>
            <p className="category-band-sub">
              {posts.length}টি পোস্ট · পিন করা আগে, তারপর সর্বশেষ
            </p>
          </div>
        </div>
        <div className="category-band-actions">
          <button
            type="button"
            className="rail-arrow"
            onClick={() => scrollRail(-1)}
            aria-label={`${category.name} — আগের পোস্টগুলো দেখুন`}
          >
            ←
          </button>
          <button
            type="button"
            className="rail-arrow"
            onClick={() => scrollRail(1)}
            aria-label={`${category.name} — পরের পোস্টগুলো দেখুন`}
          >
            →
          </button>
          {onViewAll ? (
            <button type="button" className="band-view-all" onClick={() => onViewAll(category.id)}>
              সবগুলো দেখুন →
            </button>
          ) : null}
        </div>
      </div>
      <div className="post-rail" ref={railRef}>
        {posts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>
    </section>
  )
}
