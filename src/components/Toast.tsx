import { useEffect, useState } from 'react'

interface ToastItem {
  id: number
  message: string
  kind: 'success' | 'error' | 'info'
}

let nextId = 1
const listeners = new Set<(toast: ToastItem) => void>()

export function showToast(message: string, kind: ToastItem['kind'] = 'success'): void {
  const toast: ToastItem = { id: nextId++, message, kind }
  listeners.forEach((fn) => fn(toast))
}

export function ToastHost() {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  useEffect(() => {
    const add = (toast: ToastItem) => {
      setToasts((prev) => [...prev, toast])
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== toast.id))
      }, 3500)
    }
    listeners.add(add)
    return () => {
      listeners.delete(add)
    }
  }, [])

  return (
    <div className="toast-host" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.kind}`}>
          {t.kind === 'success' ? '✓' : t.kind === 'error' ? '⚠' : 'ℹ'} {t.message}
        </div>
      ))}
    </div>
  )
}
