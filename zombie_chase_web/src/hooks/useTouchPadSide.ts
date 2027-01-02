import { useCallback, useEffect, useState } from 'react'

export type TouchPadSide = 'left' | 'right'

const STORAGE_KEY = 'zombie-chase-touch-pad-side'

function readStoredSide(): TouchPadSide {
  if (typeof window === 'undefined') return 'right'
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw === 'left' ? 'left' : 'right'
  } catch {
    return 'right'
  }
}

export function useTouchPadSide(): [TouchPadSide, () => void] {
  const [side, setSide] = useState<TouchPadSide>(readStoredSide)

  useEffect(() => {
    setSide(readStoredSide())
  }, [])

  const toggleSide = useCallback(() => {
    setSide((prev) => {
      const next: TouchPadSide = prev === 'right' ? 'left' : 'right'
      try {
        window.localStorage.setItem(STORAGE_KEY, next)
      } catch {
        /* ignore quota / private mode */
      }
      return next
    })
  }, [])

  return [side, toggleSide]
}