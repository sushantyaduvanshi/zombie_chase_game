import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { GridPosition } from '../api/types'
import type { ZombieCosmeticOverlay } from '../game/npcs/npcRenderState'

const ADJACENT_ATTACK_MS = 400
const STUN_OVERLAY_MS = 300

function manhattan(a: GridPosition, b: GridPosition): number {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col)
}

function cellKey(p: GridPosition): string {
  return `${p.row},${p.col}`
}

export type ZombieFacing = 'left' | 'right'

export type UseZombieCosmeticStateOptions = {
  enabled: boolean
  displayPosition: GridPosition
  heroPosition: GridPosition
  facing: ZombieFacing
  stepIntervalMs: number
}

export function useZombieCosmeticState({
  enabled,
  displayPosition,
  heroPosition,
  facing,
  stepIntervalMs,
}: UseZombieCosmeticStateOptions) {
  const [overlay, setOverlay] = useState<ZombieCosmeticOverlay | null>(null)
  const lastCellRef = useRef(cellKey(displayPosition))
  const lastFacingRef = useRef<ZombieFacing | null>(null)
  const overlayTimerRef = useRef<number | null>(null)

  const clearOverlayTimer = () => {
    if (overlayTimerRef.current !== null) {
      window.clearTimeout(overlayTimerRef.current)
      overlayTimerRef.current = null
    }
  }

  const flashOverlay = (next: ZombieCosmeticOverlay, ms: number) => {
    clearOverlayTimer()
    setOverlay(next)
    overlayTimerRef.current = window.setTimeout(() => {
      setOverlay(null)
      overlayTimerRef.current = null
    }, ms)
  }

  useLayoutEffect(() => {
    if (!enabled) {
      clearOverlayTimer()
      setOverlay(null)
      lastCellRef.current = cellKey(displayPosition)
      lastFacingRef.current = facing
      return
    }

    const key = cellKey(displayPosition)
    if (key === lastCellRef.current) return

    const previousFacing = lastFacingRef.current
    lastCellRef.current = key
    lastFacingRef.current = facing

    const turned = previousFacing !== null && previousFacing !== facing
    if (turned) {
      flashOverlay('attacking', stepIntervalMs)
      return
    }

    const adjacent = manhattan(displayPosition, heroPosition) === 1
    if (adjacent) {
      flashOverlay('attacking', ADJACENT_ATTACK_MS)
      return
    }

    if (Math.random() < 1 / 8) {
      flashOverlay('stunned', STUN_OVERLAY_MS)
    }
  }, [
    enabled,
    displayPosition.row,
    displayPosition.col,
    heroPosition.row,
    heroPosition.col,
    facing,
    stepIntervalMs,
  ])

  useEffect(() => () => clearOverlayTimer(), [])

  return overlay
}