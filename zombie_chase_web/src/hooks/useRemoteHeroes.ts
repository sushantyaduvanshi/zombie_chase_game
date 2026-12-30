import { useCallback, useState } from 'react'
import type { GridPosition } from '../api/types'

export type RemoteHeroPhase = 'playing' | 'won'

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
      setRemoteHeroes((prev) => ({
        ...prev,
        [heroId]: {
          position,
          phase: prev[heroId]?.phase ?? 'playing',
        },
      }))
    },
    [selfHeroId],
  )

  const onHeroLeft = useCallback((heroId: string) => {
    setRemoteHeroes((prev) => {
      const existing = prev[heroId]
      if (existing?.phase === 'won') return prev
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

  return {
    remoteHeroes,
    clearRemotes,
    removeRemoteHero,
    handlers: { onMapJoined, onHeroMove, onHeroLeft, onHeroVictory },
  }
}