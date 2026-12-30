import type { GridPosition } from '../api/types'

export const AUTHORITATIVE_ZOMBIE_CATCH_UP_QUEUE = 3

export type MapJoinedZombie = {
  zombie_id: string
  position: GridPosition
  walk_speed?: number
  movement_mode?: string
  seq?: number
}

export type ZombieMovePayload = {
  zombie_id: string
  to: GridPosition
  facing?: 'left' | 'right' | null
  step_duration_ms?: number
  seq: number
}

export type AuthoritativeZombieRecord = {
  networkPosition: GridPosition
  stepDurationMs: number
  lastSeq: number
  facing: 'left' | 'right'
}

function defaultStepMs(walkSpeed: number | undefined): number {
  const speed = walkSpeed && walkSpeed > 0 ? walkSpeed : 0.5
  return Math.max(200, Math.round((0.35 / speed) * 1000))
}

export function seedAuthoritativeZombies(
  zombies: MapJoinedZombie[],
): Record<string, AuthoritativeZombieRecord> {
  const out: Record<string, AuthoritativeZombieRecord> = {}
  for (const z of zombies) {
    out[z.zombie_id] = {
      networkPosition: { row: z.position.row, col: z.position.col },
      stepDurationMs: defaultStepMs(z.walk_speed),
      lastSeq: typeof z.seq === 'number' ? z.seq : 0,
      facing: 'right',
    }
  }
  return out
}

export function applyAuthoritativeZombieMove(
  state: Record<string, AuthoritativeZombieRecord>,
  payload: ZombieMovePayload,
): Record<string, AuthoritativeZombieRecord> {
  const prev = state[payload.zombie_id]
  if (!prev) return state
  if (payload.seq <= prev.lastSeq) return state

  let facing = prev.facing
  if (payload.facing === 'left' || payload.facing === 'right') {
    facing = payload.facing
  }

  const stepDurationMs =
    typeof payload.step_duration_ms === 'number' && payload.step_duration_ms > 0
      ? payload.step_duration_ms
      : prev.stepDurationMs

  return {
    ...state,
    [payload.zombie_id]: {
      networkPosition: { row: payload.to.row, col: payload.to.col },
      stepDurationMs,
      lastSeq: payload.seq,
      facing,
    },
  }
}