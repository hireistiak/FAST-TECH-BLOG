import { useState } from 'react'
import { reactToPost } from '../lib/firestore'
import { hasReacted, markReacted } from '../lib/utils'
import { showToast } from './Toast'
import type { Post, ReactionKey } from '../types'

const LABELS: { key: ReactionKey; emoji: string; label: string }[] = [
  { key: 'useful', emoji: '👍', label: 'Useful' },
  { key: 'helpful', emoji: '💡', label: 'Helpful' },
  { key: 'awesome', emoji: '🔥', label: 'Awesome' },
]

export function Reactions({ post }: { post: Post }) {
  const [counts, setCounts] = useState(post.reactions)
  const [done, setDone] = useState<Record<ReactionKey, boolean>>({
    useful: hasReacted(post.slug, 'useful'),
    helpful: hasReacted(post.slug, 'helpful'),
    awesome: hasReacted(post.slug, 'awesome'),
  })

  const onReact = async (key: ReactionKey) => {
    if (done[key]) {
      showToast('আপনি ইতিমধ্যে এই রিঅ্যাকশন দিয়েছেন', 'info')
      return
    }
    try {
      await reactToPost(post.id, key)
      markReacted(post.slug, key)
      setCounts((c) => ({ ...c, [key]: c[key] + 1 }))
      setDone((d) => ({ ...d, [key]: true }))
    } catch {
      showToast('রিঅ্যাকশন দেওয়া যায়নি', 'error')
    }
  }

  return (
    <div className="reactions" aria-label="পোস্টে রিঅ্যাকশন দিন">
      <span className="reactions-label">এই পোস্টটি কেমন লাগলো?</span>
      <div className="reaction-row">
        {LABELS.map(({ key, emoji, label }) => (
          <button
            key={key}
            type="button"
            className={`reaction-btn ${done[key] ? 'reacted' : ''}`}
            onClick={() => onReact(key)}
            aria-pressed={done[key]}
          >
            <span className="reaction-emoji">{emoji}</span>
            <span>{label}</span>
            <span className="reaction-count">{counts[key].toLocaleString('bn-BD')}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
