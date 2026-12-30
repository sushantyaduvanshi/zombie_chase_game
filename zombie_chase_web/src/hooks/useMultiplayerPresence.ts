import { useEffect, useMemo } from 'react'
import type { MapWebSocketHandlers } from '../api/gameSocket'
import type { GridPosition } from '../api/types'
import { useAuthoritativeZombies } from './useAuthoritativeZombies'
import { useHeroMovementSync } from './useHeroMovementSync'
import { useRemoteHeroes } from './useRemoteHeroes'

export type UseMultiplayerPresenceOptions = {
  enabled: boolean
  authoritativeZombies: boolean
  mapId: string | undefined
  heroId: string | undefined
  heroPosition: GridPosition
  sendMoves: boolean
}

export function useMultiplayerPresence({
  enabled,
  authoritativeZombies,
  mapId,
  heroId,
  heroPosition,
  sendMoves,
}: UseMultiplayerPresenceOptions) {
  const {
    remoteHeroes,
    clearRemotes,
    removeRemoteHero,
    markRemoteAwaitingRespawn,
    handlers: remoteHandlers,
  } = useRemoteHeroes(heroId)
  const {
    renderById: authoritativeZombiesById,
    collisionPositions: authoritativeZombiePositions,
    handlers: zombieHandlers,
    clear: clearAuthoritativeZombies,
  } = useAuthoritativeZombies(enabled && authoritativeZombies)

  useEffect(() => {
    if (!enabled) {
      clearRemotes()
      clearAuthoritativeZombies()
    }
  }, [enabled, heroId, clearRemotes, clearAuthoritativeZombies])

  const wsHandlers = useMemo((): MapWebSocketHandlers => {
    const {
      onMapJoined: onHeroesJoined,
      onHeroMove,
      onHeroLeft,
      onHeroVictory,
      onHeroDowned,
      onHeroDefeat,
    } = remoteHandlers
    const { onMapJoined: onZombiesJoined, onZombieMove } = zombieHandlers
    return {
      onMapJoined: (heroes, zombies) => {
        onHeroesJoined(heroes)
        onZombiesJoined?.(heroes, zombies)
      },
      onHeroMove,
      onHeroLeft,
      onHeroVictory,
      onHeroDowned,
      onHeroDefeat,
      onZombieMove,
    }
  }, [remoteHandlers, zombieHandlers])

  const { sendHeroVictory, sendHeroDowned, sendHeroRespawn, sendHeroDefeat } =
    useHeroMovementSync({
    mapId,
    heroId,
    heroPosition,
    connected: enabled,
    sendMoves: enabled && sendMoves,
    wsHandlers,
  })

  const remoteHeroEntries = useMemo(
    () => Object.entries(remoteHeroes),
    [remoteHeroes],
  )

  return {
    remoteHeroEntries,
    authoritativeZombiesById,
    authoritativeZombiePositions,
    sendHeroVictory,
    sendHeroDowned,
    sendHeroRespawn,
    sendHeroDefeat,
    removeRemoteHero,
    markRemoteAwaitingRespawn,
  }
}