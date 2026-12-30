import { multiplayerStrategy } from './multiplayerStrategy'
import { soloStrategy } from './soloStrategy'
import type { GamePlayMode, GameplayStrategy } from './types'

export function createGameplayStrategy(mode: GamePlayMode): GameplayStrategy {
  return mode === 'multiplayer' ? multiplayerStrategy : soloStrategy
}