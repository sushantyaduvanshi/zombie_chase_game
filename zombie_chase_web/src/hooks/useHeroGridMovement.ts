import { useCallback, useEffect, useRef, useState } from 'react'
import type { GridPosition } from '../api/types'
import { isWalkable } from '../game/map/isWalkable'

export type Facing = 'left' | 'right'

type Direction = {
  dr: number
  dc: number
}

const KEY_TO_DIR: Record<string, Direction> = {
  ArrowUp: { dr: -1, dc: 0 },
  ArrowDown: { dr: 1, dc: 0 },
  ArrowLeft: { dr: 0, dc: -1 },
  ArrowRight: { dr: 0, dc: 1 },
  w: { dr: -1, dc: 0 },
  W: { dr: -1, dc: 0 },
  s: { dr: 1, dc: 0 },
  S: { dr: 1, dc: 0 },
  a: { dr: 0, dc: -1 },
  A: { dr: 0, dc: -1 },
  d: { dr: 0, dc: 1 },
  D: { dr: 0, dc: 1 },
}

const ARROW_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])

const IDLE_DEBOUNCE_MS = 150

export type UseHeroGridMovementOptions = {
  grid: number[][]
  position: GridPosition
  onPositionChange: (next: GridPosition) => void
  enabled: boolean
  stepIntervalMs: number
}

export function useHeroGridMovement({
  grid,
  position,
  onPositionChange,
  enabled,
  stepIntervalMs,
}: UseHeroGridMovementOptions) {
  const [isMoving, setIsMoving] = useState(false)
  const [facing, setFacing] = useState<Facing>('right')

  const pressedKeysRef = useRef<Set<string>>(new Set())
  const lastKeyRef = useRef<string | null>(null)
  const positionRef = useRef(position)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  positionRef.current = position

  const clearIdleTimer = () => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current)
      idleTimerRef.current = null
    }
  }

  const scheduleIdle = useCallback(() => {
    clearIdleTimer()
    idleTimerRef.current = window.setTimeout(() => {
      if (pressedKeysRef.current.size === 0) {
        setIsMoving(false)
      }
    }, IDLE_DEBOUNCE_MS)
  }, [])

  const stopInterval = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  const tryStep = useCallback(
    (dir: Direction): boolean => {
      const current = positionRef.current
      const next = { row: current.row + dir.dr, col: current.col + dir.dc }
      if (!isWalkable(grid, next.row, next.col)) {
        return false
      }
      onPositionChange(next)
      setIsMoving(true)
      clearIdleTimer()
      if (dir.dc < 0) setFacing('left')
      if (dir.dc > 0) setFacing('right')
      return true
    },
    [grid, onPositionChange],
  )

  const tick = useCallback(() => {
    const lastKey = lastKeyRef.current
    if (!lastKey || !KEY_TO_DIR[lastKey]) return
    tryStep(KEY_TO_DIR[lastKey])
  }, [tryStep])

  const startInterval = useCallback(() => {
    if (intervalRef.current !== null) return
    tick()
    intervalRef.current = window.setInterval(tick, stepIntervalMs)
  }, [tick, stepIntervalMs])

  useEffect(() => {
    if (!enabled) {
      pressedKeysRef.current.clear()
      lastKeyRef.current = null
      stopInterval()
      scheduleIdle()
      return
    }

    const onKeyDown = (event: KeyboardEvent) => {
      const code = event.key
      if (!(code in KEY_TO_DIR)) return
      if (ARROW_KEYS.has(code)) {
        event.preventDefault()
      }
      if (pressedKeysRef.current.has(code)) return
      pressedKeysRef.current.add(code)
      lastKeyRef.current = code
      setIsMoving(true)
      clearIdleTimer()
      startInterval()
    }

    const onKeyUp = (event: KeyboardEvent) => {
      const code = event.key
      if (!(code in KEY_TO_DIR)) return
      pressedKeysRef.current.delete(code)
      if (lastKeyRef.current === code) {
        const remaining = [...pressedKeysRef.current]
        lastKeyRef.current = remaining.length > 0 ? remaining[remaining.length - 1]! : null
      }
      if (pressedKeysRef.current.size === 0) {
        stopInterval()
        scheduleIdle()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      stopInterval()
      clearIdleTimer()
      pressedKeysRef.current.clear()
    }
  }, [enabled, startInterval, stopInterval, scheduleIdle])

  return { isMoving, facing }
}