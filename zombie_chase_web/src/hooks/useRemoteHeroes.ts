import { useCallback, useState } from 'react'
import type { GridPosition } from '../api/types'

import type { RemoteHeroPhase } from '../game/npcs/npcRenderState'

export type { RemoteHeroPhase } from '../game/npcs/npcRenderState'

export type RemoteHeroState = {
  position: GridPosition
  phase: RemoteHeroPhase
}

export function useRemoteHeroes(selfHeroId: string | undefined) {
  const [remoteHeroes, setRemoteHeroes] = useState<Record<string, RemoteHeroState>>({})

  const clearRemotes = useCallback(() => {
    setRemoteHeroes({})
  }, [])

  const removeRemoteHero = useCallback((heroId: string) => {
    setRemoteHeroes((prev) => {
      if (!(heroId in prev)) return prev
      const next = { ...prev }
      delete next[heroId]
      return next
    })
  }, [])

  const markRemoteAwaitingRespawn = useCallback((heroId: string) => {
    setRemoteHeroes((prev) => {
      const existing = prev[heroId]
      if (existing?.phase !== 'downed') return prev
      return {
        ...prev,
        [heroId]: { ...existing, phase: 'awaitingRespawn' },
      }
    })
  }, [])

  const onMapJoined = useCallback(
    (heroes: { hero_id: string; position: GridPosition }[]) => {
      const next: Record<string, RemoteHeroState> = {}
      for (const h of heroes) {
        if (selfHeroId && h.hero_id === selfHeroId) continue
        next[h.hero_id] = { position: h.position, phase: 'playing' }
      }
      setRemoteHeroes(next)
    },
    [selfHeroId],
  )

  const onHeroMove = useCallback(
    (heroId: string, position: GridPosition) => {
      if (selfHeroId && heroId === selfHeroId) return
      setRemoteHeroes((prev) => {
        const previous = prev[heroId]?.phase ?? 'playing'
        const phase =
          previous === 'downed' || previous === 'awaitingRespawn' ? 'playing' : previous
        return {
          ...prev,
          [heroId]: { position, phase },
        }
      })
    },
    [selfHeroId],
  )

  const onHeroLeft = useCallback((heroId: string) => {
    setRemoteHeroes((prev) => {
      const existing = prev[heroId]
      if (existing?.phase === 'won' || existing?.phase === 'lost') return prev
      if (!(heroId in prev)) return prev
      const next = { ...prev }
      delete next[heroId]
      return next
    })
  }, [])

  const onHeroVictory = useCallback(
    (heroId: string, position: GridPosition) => {
      if (selfHeroId && heroId === selfHeroId) return
      setRemoteHeroes((prev) => ({
        ...prev,
        [heroId]: { position, phase: 'won' },
      }))
    },
    [selfHeroId],
  )

  const onHeroDowned = useCallback(
    (heroId: string, _lives: number, position: GridPosition) => {
      if (selfHeroId && heroId === selfHeroId) return
      setRemoteHeroes((prev) => ({
        ...prev,
        [heroId]: { position, phase: 'downed' },
      }))
    },
    [selfHeroId],
  )

  const onHeroDefeat = useCallback(
    (heroId: string, position: GridPosition) => {
      if (selfHeroId && heroId === selfHeroId) return
      setRemoteHeroes((prev) => ({
        ...prev,
        [heroId]: { position, phase: 'lost' },
      }))
    },
    [selfHeroId],
  )

  return {
    remoteHeroes,
    clearRemotes,
    removeRemoteHero,
    markRemoteAwaitingRespawn,
    handlers: {
      onMapJoined,
      onHeroMove,
      onHeroLeft,
      onHeroVictory,
      onHeroDowned,
      onHeroDefeat,
    },
  }
}