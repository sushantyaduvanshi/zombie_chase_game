import { useEffect, useRef, useState } from 'react'
import type { GridPosition } from '../api/types'

export type GridFacing = 'left' | 'right'

function cellKey(p: GridPosition): string {
  return `${p.row},${p.col}`
}

function manhattan(a: GridPosition, b: GridPosition): number {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col)
}

export type UseSmoothedGridPositionResult = {
  position: GridPosition
  isMoving: boolean
  facing: GridFacing
}

/**
 * Turns discrete network cell updates into one step at a time, paced at stepIntervalMs,
 * so CSS left/top transitions can finish before the next cell (avoids stutter when WS bursts).
 */
export function useSmoothedGridPosition(
  networkPosition: GridPosition,
  stepIntervalMs: number,
): UseSmoothedGridPositionResult {
  const [display, setDisplay] = useState(networkPosition)
  const [isMoving, setIsMoving] = useState(false)
  const [facing, setFacing] = useState<GridFacing>('right')

  const queueRef = useRef<GridPosition[]>([])
  const steppingRef = useRef(false)
  const displayRef = useRef(display)
  displayRef.current = display
  const stepMsRef = useRef(stepIntervalMs)
  stepMsRef.current = stepIntervalMs

  const updateFacing = (from: GridPosition, to: GridPosition) => {
    if (to.col < from.col) setFacing('left')
    else if (to.col > from.col) setFacing('right')
  }

  const drainRef = useRef<() => void>(() => {})

  drainRef.current = () => {
    if (steppingRef.current) return
    const next = queueRef.current[0]
    if (!next) {
      setIsMoving(false)
      return
    }

    const from = displayRef.current
    if (cellKey(from) === cellKey(next)) {
      queueRef.current.shift()
      drainRef.current()
      return
    }

    steppingRef.current = true
    setIsMoving(true)
    updateFacing(from, next)
    const to = { row: next.row, col: next.col }
    displayRef.current = to
    setDisplay(to)
    queueRef.current.shift()

    window.setTimeout(() => {
      steppingRef.current = false
      drainRef.current()
    }, stepMsRef.current)
  }

  useEffect(() => {
    const from = displayRef.current
    const target = networkPosition
    if (cellKey(from) === cellKey(target)) return

    const lastQueued = queueRef.current[queueRef.current.length - 1]
    if (lastQueued && cellKey(lastQueued) === cellKey(target)) return

    if (manhattan(from, target) > 1) {
      queueRef.current = []
      steppingRef.current = false
      displayRef.current = target
      setDisplay(target)
      setIsMoving(false)
      return
    }

    queueRef.current.push({ row: target.row, col: target.col })
    drainRef.current()
  }, [networkPosition.row, networkPosition.col])

  useEffect(() => {
    return () => {
      queueRef.current = []
      steppingRef.current = false
    }
  }, [])

  return { position: display, isMoving, facing }
}