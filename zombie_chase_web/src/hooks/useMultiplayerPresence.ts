import { useEffect, useMemo } from 'react'
import type { GridPosition } from '../api/types'
import { useHeroMovementSync } from './useHeroMovementSync'
import { useRemoteHeroes } from './useRemoteHeroes'

export type UseMultiplayerPresenceOptions = {
  enabled: boolean
  mapId: string | undefined
  heroId: string | undefined
  heroPosition: GridPosition
  sendMoves: boolean
}

export function useMultiplayerPresence({
  enabled,
  mapId,
  heroId,
  heroPosition,
  sendMoves,
}: UseMultiplayerPresenceOptions) {
  const { remoteHeroes, clearRemotes, handlers } = useRemoteHeroes(heroId)

  useEffect(() => {
    if (!enabled) clearRemotes()
  }, [enabled, heroId, clearRemotes])

  useHeroMovementSync({
    mapId,
    heroId,
    heroPosition,
    connected: enabled,
    sendMoves: enabled && sendMoves,
    wsHandlers: handlers,
  })

  const remoteHeroEntries = useMemo(
    () => Object.entries(remoteHeroes),
    [remoteHeroes],
  )

  return { remoteHeroEntries }
}