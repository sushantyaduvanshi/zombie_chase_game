import type { GridPosition } from '../../api/types'
import {
  chaseStepBfs,
  createPersistentRandomWalker,
  manhattanDistance,
} from './gridMovement'

export const CHASE_ACTIVATION_STEPS = 10

export type ZombieMovementMode = 'random' | 'chase_hero'

export type ZombieMovementStrategy = {
  pickNext(
    grid: number[][],
    zombie: GridPosition,
    hero?: GridPosition | null,
  ): GridPosition | null
}

export function createRandomZombieStrategy(): ZombieMovementStrategy {
  const randomWalker = createPersistentRandomWalker()
  return {
    pickNext(grid, zombie) {
      return randomWalker.step(grid, zombie)
    },
  }
}

export function createChaseHeroZombieStrategy(): ZombieMovementStrategy {
  const randomWalker = createPersistentRandomWalker()
  return {
    pickNext(grid, zombie, hero) {
      if (hero == null) {
        return randomWalker.step(grid, zombie)
      }
      const distance = manhattanDistance(zombie, hero)
      if (distance > CHASE_ACTIVATION_STEPS) {
        return randomWalker.step(grid, zombie)
      }
      randomWalker.reset()
      if (distance === 0) {
        return randomWalker.step(grid, zombie)
      }
      return chaseStepBfs(grid, zombie, hero)
    },
  }
}

export function zombieMovementStrategyForMode(
  mode: ZombieMovementMode,
): ZombieMovementStrategy {
  return mode === 'chase_hero'
    ? createChaseHeroZombieStrategy()
    : createRandomZombieStrategy()
}