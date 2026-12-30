import { useMemo } from 'react'
import { createGameplayStrategy } from './createGameplayStrategy'
import type { GamePlayMode } from './types'

/** Returns the active gameplay strategy for the selected mode (factory accessor for components). */
export function useGameplayStrategy(mode: GamePlayMode | null) {
  return useMemo(() => (mode ? createGameplayStrategy(mode) : null), [mode])
}