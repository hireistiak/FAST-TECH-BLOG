import { useCallback, useEffect, useState } from 'react'

export const MIN_FONT = 15
export const MAX_FONT = 24
const KEY = 'ftb-reader-font-size'

function initialSize(): number {
  const saved = Number(localStorage.getItem(KEY) ?? 0)
  if (saved >= MIN_FONT && saved <= MAX_FONT) return saved
  return 18
}

/** Article reader font size — actually applied to the article body and persisted. */
export function useFontSize() {
  const [size, setSizeState] = useState<number>(initialSize)

  useEffect(() => {
    localStorage.setItem(KEY, String(size))
  }, [size])

  const setSize = useCallback((next: number) => {
    setSizeState(Math.min(MAX_FONT, Math.max(MIN_FONT, Math.round(next))))
  }, [])
  const increase = useCallback(() => setSizeState((s) => Math.min(MAX_FONT, s + 1)), [])
  const decrease = useCallback(() => setSizeState((s) => Math.max(MIN_FONT, s - 1)), [])

  return { size, setSize, increase, decrease, min: MIN_FONT, max: MAX_FONT }
}
