import { useEffect, useState } from 'react'

function touchFriendlyViewport(): boolean {
  if (typeof window === 'undefined') return false
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const narrow = window.matchMedia('(max-width: 1024px)').matches
  return coarse || narrow
}

export function useTouchGamepadVisible(playable: boolean, movementActive: boolean): boolean {
  const [touchFriendly, setTouchFriendly] = useState(touchFriendlyViewport)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const coarseMq = window.matchMedia('(pointer: coarse)')
    const narrowMq = window.matchMedia('(max-width: 1024px)')
    const update = () => setTouchFriendly(coarseMq.matches || narrowMq.matches)
    update()
    coarseMq.addEventListener('change', update)
    narrowMq.addEventListener('change', update)
    return () => {
      coarseMq.removeEventListener('change', update)
      narrowMq.removeEventListener('change', update)
    }
  }, [])

  return playable && movementActive && touchFriendly
}