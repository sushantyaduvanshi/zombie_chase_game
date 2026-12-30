import { useCallback, useEffect, useState } from 'react'
import type { GridPosition } from '../api/types'
import type { HeroLifePhase } from './useHeroLifeState'

export type UseWinConditionOptions = {
  finish: GridPosition
  heroPosition: GridPosition
  playable: boolean
  lifePhase: HeroLifePhase
}

export function useWinCondition({
  finish,
  heroPosition,
  playable,
  lifePhase,
}: UseWinConditionOptions) {
  const [hasWon, setHasWon] = useState(false)

  useEffect(() => {
    if (!playable || lifePhase !== 'playing' || hasWon) return
    if (heroPosition.row === finish.row && heroPosition.col === finish.col) {
      setHasWon(true)
    }
  }, [playable, lifePhase, hasWon, heroPosition, finish.row, finish.col])

  const resetWin = useCallback(() => {
    setHasWon(false)
  }, [])

  return { hasWon, resetWin }
}