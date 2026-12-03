import { useCallback, useEffect, useState } from 'react'

export const MIN_FONT = 15
export const MAX_FONT = 25
export const DEFAULT_FONT = 18
/** One click changes the article body by 2px. */
export const FONT_STEP = 2
const KEY = 'ftb-reader-font-size'

function initialSize(): number {
  const saved = Number(localStorage.getItem(KEY) ?? 0)
  if (saved >= MIN_FONT && saved <= MAX_FONT) return saved
  return DEFAULT_FONT
}

/**
 * Article reader font size — really applied to the article body and persisted.
 * `percent` is the size relative to the default (18px = 100%).
 */
export function useFontSize() {
  const [size, setSizeState] = useState<number>(initialSize)

  useEffect(() => {
    localStorage.setItem(KEY, String(size))
  }, [size])

  const setSize = useCallback((next: number) => {
    setSizeState(Math.min(MAX_FONT, Math.max(MIN_FONT, Math.round(next))))
  }, [])
  const increase = useCallback(() => setSizeState((s) => Math.min(MAX_FONT, s + FONT_STEP)), [])
  const decrease = useCallback(() => setSizeState((s) => Math.max(MIN_FONT, s - FONT_STEP)), [])
  const percent = Math.round((size / DEFAULT_FONT) * 100)

  return { size, percent, setSize, increase, decrease, min: MIN_FONT, max: MAX_FONT }
}
