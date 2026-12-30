import { useCallback, useState } from 'react'
import type { GridPosition } from '../api/types'

export type RemoteHeroState = {
  position: GridPosition
}

export function useRemoteHeroes(selfHeroId: string | undefined) {
  const [remoteHeroes, setRemoteHeroes] = useState<Record<string, RemoteHeroState>>({})

  const clearRemotes = useCallback(() => {
    setRemoteHeroes({})
  }, [])

  const onMapJoined = useCallback(
    (heroes: { hero_id: string; position: GridPosition }[]) => {
      const next: Record<string, RemoteHeroState> = {}
      for (const h of heroes) {
        if (selfHeroId && h.hero_id === selfHeroId) continue
        next[h.hero_id] = { position: h.position }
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
        [heroId]: { position },
      }))
    },
    [selfHeroId],
  )

  const onHeroLeft = useCallback((heroId: string) => {
    setRemoteHeroes((prev) => {
      if (!(heroId in prev)) return prev
      const next = { ...prev }
      delete next[heroId]
      return next
    })
  }, [])

  return {
    remoteHeroes,
    clearRemotes,
    handlers: { onMapJoined, onHeroMove, onHeroLeft },
  }
}