import { useEffect, useState } from 'react'

const envEnabled = import.meta.env.VITE_DEBUG_GRID === 'true'

/** Dev overlay: ` (backtick) toggles grid 0/1 labels when playable. */
export function useGridDebugMode(playable: boolean) {
  const [showGridDebug, setShowGridDebug] = useState(envEnabled)

  useEffect(() => {
    if (!import.meta.env.DEV || !playable) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === '`' || event.key === '~') {
        event.preventDefault()
        setShowGridDebug((on) => !on)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [playable])

  return showGridDebug
}