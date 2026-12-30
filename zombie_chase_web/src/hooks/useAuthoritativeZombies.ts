import { useCallback, useMemo, useState } from 'react'
import type { MapWebSocketHandlers } from '../api/gameSocket'
import type { GridPosition } from '../api/types'
import {
  applyAuthoritativeZombieMove,
  seedAuthoritativeZombies,
  type AuthoritativeZombieRecord,
  type MapJoinedZombie,
  type ZombieMovePayload,
} from './authoritativeZombieReducer'

export type AuthoritativeZombieRender = {
  networkPosition: GridPosition
  stepDurationMs: number
  facing: 'left' | 'right'
}

export function useAuthoritativeZombies(enabled: boolean) {
  const [byId, setById] = useState<Record<string, AuthoritativeZombieRecord>>({})

  const clear = useCallback(() => {
    setById({})
  }, [])

  const onMapJoined = useCallback(
    (_heroes: { hero_id: string; position: GridPosition }[], zombies?: MapJoinedZombie[]) => {
      if (!enabled || !zombies?.length) {
        if (!enabled) clear()
        return
      }
      setById(seedAuthoritativeZombies(zombies))
    },
    [enabled, clear],
  )

  const onZombieMove = useCallback(
    (payload: ZombieMovePayload) => {
      if (!enabled) return
      setById((prev) => applyAuthoritativeZombieMove(prev, payload))
    },
    [enabled],
  )

  const handlers = useMemo(
    (): Pick<MapWebSocketHandlers, 'onMapJoined' | 'onZombieMove'> => ({
      onMapJoined,
      onZombieMove,
    }),
    [onMapJoined, onZombieMove],
  )

  const renderById = useMemo((): Record<string, AuthoritativeZombieRender> => {
    const out: Record<string, AuthoritativeZombieRender> = {}
    for (const [id, rec] of Object.entries(byId)) {
      out[id] = {
        networkPosition: rec.networkPosition,
        stepDurationMs: rec.stepDurationMs,
        facing: rec.facing,
      }
    }
    return out
  }, [byId])

  const collisionPositions = useMemo((): Record<string, GridPosition> => {
    const out: Record<string, GridPosition> = {}
    for (const [id, rec] of Object.entries(byId)) {
      out[id] = rec.networkPosition
    }
    return out
  }, [byId])

  return { renderById, collisionPositions, handlers, clear }
}