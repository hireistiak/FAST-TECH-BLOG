export type PostStatus = 'published' | 'draft' | 'scheduled'

export interface Post {
  id: string
  title: string
  slug: string
  categoryId: string
  categoryName?: string
  excerpt: string
  content: string
  thumbnailUrl?: string
  seoDescription?: string
  tags: string[]
  pinned: boolean
  status: PostStatus
  views: number
  reactions: { useful: number; helpful: number; awesome: number }
  publishedAt: number | null
  scheduledAt?: number | null
  createdAt: number
  updatedAt: number
}

export interface Category {
  id: string
  name: string
  slug: string
  description?: string
  color?: string
  createdAt: number
}

export type CommentStatus = 'pending' | 'approved' | 'rejected'

export interface BlogComment {
  id: string
  postId: string
  postSlug?: string
  authorName: string
  text: string
  status: CommentStatus
  createdAt: number
}

export type SuggestionStatus = 'open' | 'planned' | 'done' | 'dismissed'

export interface Suggestion {
  id: string
  title: string
  description?: string
  authorName?: string
  upvotes: number
  status: SuggestionStatus
  createdAt: number
}

export interface SiteSettings {
  blogName: string
  tagline: string
  about: string
  socials: {
    facebook: string
    youtube: string
    instagram: string
    twitter: string
    linkedin: string
    github: string
  }
}

export interface TocItem {
  id: string
  text: string
  level: number
}

export type ReactionKey = 'useful' | 'helpful' | 'awesome'
