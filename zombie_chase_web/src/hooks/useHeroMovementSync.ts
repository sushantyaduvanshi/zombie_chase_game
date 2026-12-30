import { useCallback, useEffect, useRef } from 'react'
import type { MapWebSocketHandlers } from '../api/gameSocket'
import { openMapWebSocket, type GameWebSocket } from '../api/gameSocket'
import type { GridPosition } from '../api/types'

export type UseHeroMovementSyncOptions = {
  mapId: string | undefined
  heroId: string | undefined
  heroPosition: GridPosition
  /** Open join_map WebSocket and receive other players' hero_move. */
  connected: boolean
  /** Send hero_move when the local grid position changes. */
  sendMoves: boolean
  wsHandlers: MapWebSocketHandlers
}

function positionKey(position: GridPosition): string {
  return `${position.row},${position.col}`
}

/** Keeps a map WebSocket open (join_map) and sends hero_move when the grid position changes. */
export function useHeroMovementSync({
  mapId,
  heroId,
  heroPosition,
  connected,
  sendMoves,
  wsHandlers,
}: UseHeroMovementSyncOptions) {
  const socketRef = useRef<GameWebSocket | null>(null)
  const lastSentRef = useRef<string>('')
  const pendingRef = useRef<GridPosition | null>(null)
  const handlersRef = useRef(wsHandlers)
  handlersRef.current = wsHandlers

  const flush = (heroIdValue: string, position: GridPosition) => {
    const key = positionKey(position)
    if (key === lastSentRef.current) return
    const socket = socketRef.current
    if (!socket) {
      pendingRef.current = position
      return
    }
    lastSentRef.current = key
    pendingRef.current = null
    socket.sendHeroMove(heroIdValue, position)
  }

  useEffect(() => {
    if (!connected || !heroId || !mapId) {
      socketRef.current?.close()
      socketRef.current = null
      pendingRef.current = null
      lastSentRef.current = ''
      return
    }

    let cancelled = false

    void openMapWebSocket(mapId, heroId, {
      onMapJoined: (heroes, zombies) =>
        handlersRef.current.onMapJoined?.(heroes, zombies),
      onHeroMove: (id, pos) => handlersRef.current.onHeroMove?.(id, pos),
      onHeroLeft: (id) => handlersRef.current.onHeroLeft?.(id),
      onHeroVictory: (id, pos) => handlersRef.current.onHeroVictory?.(id, pos),
      onHeroVictoryAck: (id, pos) => handlersRef.current.onHeroVictoryAck?.(id, pos),
      onHeroDowned: (id, lives, pos) =>
        handlersRef.current.onHeroDowned?.(id, lives, pos),
      onHeroDefeat: (id, pos) => handlersRef.current.onHeroDefeat?.(id, pos),
      onZombieMove: (payload) => handlersRef.current.onZombieMove?.(payload),
    })
      .then((socket) => {
        if (cancelled) {
          socket.close()
          return
        }
        socketRef.current = socket
        if (sendMoves) {
          const target = pendingRef.current ?? heroPosition
          flush(heroId, target)
        }
      })
      .catch(() => {
        socketRef.current = null
      })

    return () => {
      cancelled = true
      socketRef.current?.close()
      socketRef.current = null
      lastSentRef.current = ''
    }
  }, [connected, heroId, mapId])

  useEffect(() => {
    if (!sendMoves || !heroId) return
    flush(heroId, heroPosition)
  }, [sendMoves, heroId, heroPosition.row, heroPosition.col, heroPosition])

  const sendHeroVictory = useCallback((heroIdValue: string) => {
    socketRef.current?.sendHeroVictory(heroIdValue)
  }, [])

  const sendHeroDowned = useCallback(
    (heroIdValue: string, lives: number, position: GridPosition) => {
      socketRef.current?.sendHeroDowned(heroIdValue, lives, position)
    },
    [],
  )

  const sendHeroRespawn = useCallback(
    (heroIdValue: string, lives: number, position: GridPosition) => {
      socketRef.current?.sendHeroRespawn(heroIdValue, lives, position)
    },
    [],
  )

  const sendHeroDefeat = useCallback((heroIdValue: string) => {
    socketRef.current?.sendHeroDefeat(heroIdValue)
  }, [])

  return { sendHeroVictory, sendHeroDowned, sendHeroRespawn, sendHeroDefeat }
}