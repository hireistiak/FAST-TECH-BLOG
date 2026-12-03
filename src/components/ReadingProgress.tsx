import { useEffect, useState } from 'react'

/**
 * Reading-progress bar — a gradient pill fixed to the top of the viewport
 * with a glowing knob that travels along it as you scroll.
 */
export function ReadingProgress() {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement
      const total = el.scrollHeight - el.clientHeight
      setProgress(total > 0 ? Math.min(100, (el.scrollTop / total) * 100) : 0)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="reading-progress" aria-hidden="true">
      <div className="reading-progress-fill" style={{ width: `${progress}%` }} />
      <div className="reading-progress-knob" style={{ left: `${progress}%` }} />
    </div>
  )
}
