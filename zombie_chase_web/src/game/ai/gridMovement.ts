import type { GridPosition } from '../../api/types'
import { isWalkable } from '../map/isWalkable'

export const CARDINAL_DIRECTIONS: ReadonlyArray<{ dr: number; dc: number }> = [
  { dr: -1, dc: 0 },
  { dr: 1, dc: 0 },
  { dr: 0, dc: -1 },
  { dr: 0, dc: 1 },
]

export function manhattanDistance(a: GridPosition, b: GridPosition): number {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col)
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j]!, copy[i]!]
  }
  return copy
}

export type GridDirection = { dr: number; dc: number }

function stepInDirection(from: GridPosition, dir: GridDirection): GridPosition {
  return { row: from.row + dir.dr, col: from.col + dir.dc }
}

/** Keeps moving in the same cardinal direction until blocked, then picks a new random heading. */
export function createPersistentRandomWalker() {
  let heading: GridDirection | null = null

  return {
    step(grid: number[][], from: GridPosition): GridPosition | null {
      if (heading) {
        const next = stepInDirection(from, heading)
        if (isWalkable(grid, next.row, next.col)) {
          return next
        }
        heading = null
      }

      const choices = shuffle([...CARDINAL_DIRECTIONS])
        .map((dir) => ({ dir, next: stepInDirection(from, dir) }))
        .filter(({ next }) => isWalkable(grid, next.row, next.col))

      if (choices.length === 0) return null

      const pick = choices[Math.floor(Math.random() * choices.length)]!
      heading = pick.dir
      return pick.next
    },
    reset() {
      heading = null
    },
  }
}

export function chaseStepBfs(
  grid: number[][],
  from: GridPosition,
  target: GridPosition,
): GridPosition | null {
  if (from.row === target.row && from.col === target.col) return null

  const key = (p: GridPosition) => `${p.row},${p.col}`
  const visited = new Set<string>([key(from)])
  const parent = new Map<string, GridPosition>()
  const queue: GridPosition[] = [from]

  while (queue.length > 0) {
    const current = queue.shift()!
    if (current.row === target.row && current.col === target.col) {
      let step = current
      while (true) {
        const p = parent.get(key(step))
        if (!p || (p.row === from.row && p.col === from.col)) {
          return step
        }
        step = p
      }
    }

    for (const dir of shuffle([...CARDINAL_DIRECTIONS])) {
      const next = { row: current.row + dir.dr, col: current.col + dir.dc }
      if (!isWalkable(grid, next.row, next.col)) continue
      const k = key(next)
      if (visited.has(k)) continue
      visited.add(k)
      parent.set(k, current)
      queue.push(next)
    }
  }

  return null
}