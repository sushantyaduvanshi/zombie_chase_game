import { useEffect, useMemo, useRef, useState } from 'react'
import type { GridPosition } from '../api/types'
import {
  zombieMovementStrategyForMode,
  type ZombieMovementMode,
} from '../game/ai/zombieMovementStrategies'
import { usePageVisible } from './usePageVisible'

export type Facing = 'left' | 'right'

export type UseZombieGridMovementOptions = {
  grid: number[][]
  position: GridPosition
  heroPosition: GridPosition | null
  onPositionChange: (next: GridPosition) => void
  enabled: boolean
  stepIntervalMs: number
  movementMode: ZombieMovementMode
}

export function useZombieGridMovement({
  grid,
  position,
  heroPosition,
  onPositionChange,
  enabled,
  stepIntervalMs,
  movementMode,
}: UseZombieGridMovementOptions) {
  const [isMoving, setIsMoving] = useState(false)
  const [facing, setFacing] = useState<Facing>('right')

  const positionRef = useRef(position)
  const heroPositionRef = useRef(heroPosition)
  positionRef.current = position
  heroPositionRef.current = heroPosition

  const strategy = useMemo(
    () => zombieMovementStrategyForMode(movementMode),
    [movementMode],
  )

  const pageVisible = usePageVisible()
  const active = enabled && pageVisible

  useEffect(() => {
    if (!active) {
      setIsMoving(false)
      return
    }

    const tick = () => {
      const current = positionRef.current
      const hero = heroPositionRef.current
      const next = strategy.pickNext(grid, current, hero)
      if (!next || (next.row === current.row && next.col === current.col)) {
        setIsMoving(false)
        return
      }
      onPositionChange(next)
      setIsMoving(true)
      if (next.col < current.col) setFacing('left')
      if (next.col > current.col) setFacing('right')
    }

    tick()
    const id = window.setInterval(tick, stepIntervalMs)
    return () => window.clearInterval(id)
  }, [active, grid, onPositionChange, stepIntervalMs, strategy])

  return { isMoving, facing }
}