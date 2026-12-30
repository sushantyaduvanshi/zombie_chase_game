import { useEffect, useState } from 'react'
import { playNpcSfx } from '../game/audio/npcSfx'
import { isHeroAttackTriggerKey } from '../game/input/heroNavigationKeys'

const ATTACK_FLASH_MS = 400

/** One-shot attacking visual when the player presses a non-navigation key. */
export function useHeroAttackCosmetic(enabled: boolean) {
  const [attackUntil, setAttackUntil] = useState(0)

  useEffect(() => {
    if (!enabled) {
      setAttackUntil(0)
      return
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return
      if (!isHeroAttackTriggerKey(event.key)) return
      event.preventDefault()
      playNpcSfx('heroAttack')
      setAttackUntil(Date.now() + ATTACK_FLASH_MS)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [enabled])

  useEffect(() => {
    if (attackUntil <= Date.now()) return
    const delay = attackUntil - Date.now()
    const timer = window.setTimeout(() => setAttackUntil(0), delay)
    return () => window.clearTimeout(timer)
  }, [attackUntil])

  return attackUntil
}