import { describe, expect, it } from 'vitest'
import {
  applyAuthoritativeZombieMove,
  seedAuthoritativeZombies,
} from './authoritativeZombieReducer'

describe('authoritativeZombieReducer', () => {
  it('seeds zombies from map_joined snapshot', () => {
    const state = seedAuthoritativeZombies([
      {
        zombie_id: 'z1',
        position: { row: 1, col: 2 },
        walk_speed: 0.5,
        seq: 3,
      },
    ])
    expect(state.z1.networkPosition).toEqual({ row: 1, col: 2 })
    expect(state.z1.lastSeq).toBe(3)
    expect(state.z1.stepDurationMs).toBe(700)
  })

  it('dedupes zombie_move by seq', () => {
    const base = seedAuthoritativeZombies([
      { zombie_id: 'z1', position: { row: 0, col: 0 }, seq: 1 },
    ])
    const same = applyAuthoritativeZombieMove(base, {
      zombie_id: 'z1',
      to: { row: 0, col: 1 },
      seq: 1,
    })
    expect(same).toBe(base)
    const next = applyAuthoritativeZombieMove(base, {
      zombie_id: 'z1',
      to: { row: 0, col: 1 },
      seq: 2,
    })
    expect(next.z1.networkPosition).toEqual({ row: 0, col: 1 })
    expect(next.z1.lastSeq).toBe(2)
  })
})