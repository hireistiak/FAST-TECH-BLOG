import { useEffect, useState } from 'react'
import type { TocItem } from '../types'

export function TableOfContents({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState<string>('')

  useEffect(() => {
    const onScroll = () => {
      let current = ''
      for (const item of items) {
        const el = document.getElementById(item.id)
        if (el && el.getBoundingClientRect().top <= 120) current = item.id
      }
      setActive(current)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [items])

  if (items.length === 0) return null
  return (
    <aside className="toc glass" aria-label="সূচিপত্র">
      <h3 className="toc-title">📑 সূচিপত্র</h3>
      <ul className="toc-list">
        {items.map((item) => (
          <li key={item.id} className={item.level === 3 ? 'toc-sub' : ''}>
            <a href={`#${item.id}`} className={active === item.id ? 'toc-active' : ''}>
              {item.text}
            </a>
          </li>
        ))}
      </ul>
    </aside>
  )
}
