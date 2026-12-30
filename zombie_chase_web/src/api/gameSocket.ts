import type { GridPosition } from './types'
import { wsUrl } from './resolveAssetUrl'

const CONNECT_TIMEOUT_MS = 5_000
const PONG_TIMEOUT_MS = 5_000

export function connectAndPing(): Promise<void> {
  return new Promise((resolve, reject) => {
    const url = wsUrl('/ws')
    const ws = new WebSocket(url)
    let settled = false

    const fail = (message: string) => {
      if (settled) return
      settled = true
      window.clearTimeout(connectTimer)
      window.clearTimeout(pongTimer)
      ws.close()
      reject(new Error(message))
    }

    const succeed = () => {
      if (settled) return
      settled = true
      window.clearTimeout(connectTimer)
      window.clearTimeout(pongTimer)
      ws.close()
      resolve()
    }

    const connectTimer = window.setTimeout(
      () => fail('WebSocket connection timed out'),
      CONNECT_TIMEOUT_MS,
    )

    let pongTimer: number

    ws.onopen = () => {
      window.clearTimeout(connectTimer)
      pongTimer = window.setTimeout(() => fail('WebSocket pong timed out'), PONG_TIMEOUT_MS)
      ws.send(JSON.stringify({ event: 'ping' }))
    }

    ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(String(event.data)) as { event?: string }
        if (payload.event === 'pong') {
          succeed()
        }
      } catch {
        fail('Invalid WebSocket message')
      }
    }

    ws.onerror = () => fail('WebSocket error')
    ws.onclose = () => {
      if (!settled) {
        fail('WebSocket closed before pong')
      }
    }
  })
}

export type MapPresenceHero = {
  hero_id: string
  position: GridPosition
}

export type MapJoinedZombieSnapshot = {
  zombie_id: string
  position: GridPosition
  walk_speed?: number
  movement_mode?: string
  seq?: number
}

export type MapWebSocketHandlers = {
  onMapJoined?: (
    heroes: MapPresenceHero[],
    zombies?: MapJoinedZombieSnapshot[],
  ) => void
  onHeroMove?: (heroId: string, position: GridPosition) => void
  onHeroLeft?: (heroId: string) => void
  onHeroVictory?: (heroId: string, position: GridPosition) => void
  onHeroVictoryAck?: (heroId: string, position: GridPosition) => void
  onHeroDowned?: (heroId: string, lives: number, position: GridPosition) => void
  onHeroDefeat?: (heroId: string, position: GridPosition) => void
  onZombieMove?: (payload: {
    zombie_id: string
    to: GridPosition
    facing?: 'left' | 'right' | null
    step_duration_ms?: number
    seq: number
  }) => void
}

export type GameWebSocket = {
  sendHeroMove: (heroId: string, position: GridPosition) => void
  sendHeroVictory: (heroId: string) => void
  sendHeroDowned: (heroId: string, lives: number, position: GridPosition) => void
  sendHeroRespawn: (heroId: string, lives: number, position: GridPosition) => void
  sendHeroDefeat: (heroId: string) => void
  close: () => void
}

export function openMapWebSocket(
  mapId: string,
  heroId: string,
  handlers: MapWebSocketHandlers,
): Promise<GameWebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl('/ws'))
    let settled = false

    const fail = (message: string) => {
      if (settled) return
      settled = true
      window.clearTimeout(connectTimer)
      ws.close()
      reject(new Error(message))
    }

    const connectTimer = window.setTimeout(
      () => fail('WebSocket connection timed out'),
      CONNECT_TIMEOUT_MS,
    )

    ws.onopen = () => {
      window.clearTimeout(connectTimer)
      ws.send(JSON.stringify({ event: 'join_map', map_id: mapId, hero_id: heroId }))
    }

    ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(String(event.data)) as {
          event?: string
          heroes?: MapPresenceHero[]
          zombies?: MapJoinedZombieSnapshot[]
          hero_id?: string
          position?: GridPosition
          lives?: number
          zombie_id?: string
          to?: GridPosition
          facing?: 'left' | 'right' | null
          step_duration_ms?: number
          seq?: number
        }
        if (payload.event === 'map_joined' && Array.isArray(payload.heroes)) {
          if (!settled) {
            settled = true
            resolve({
              sendHeroMove(moveHeroId: string, position: GridPosition) {
                if (ws.readyState !== WebSocket.OPEN) return
                ws.send(
                  JSON.stringify({
                    event: 'hero_move',
                    hero_id: moveHeroId,
                    position: { row: position.row, col: position.col },
                  }),
                )
              },
              sendHeroVictory(victoryHeroId: string) {
                if (ws.readyState !== WebSocket.OPEN) return
                ws.send(JSON.stringify({ event: 'hero_victory', hero_id: victoryHeroId }))
              },
              sendHeroDowned(downedHeroId: string, lives: number, position: GridPosition) {
                if (ws.readyState !== WebSocket.OPEN) return
                ws.send(
                  JSON.stringify({
                    event: 'hero_downed',
                    hero_id: downedHeroId,
                    lives,
                    position: { row: position.row, col: position.col },
                  }),
                )
              },
              sendHeroRespawn(respawnHeroId: string, lives: number, position: GridPosition) {
                if (ws.readyState !== WebSocket.OPEN) return
                ws.send(
                  JSON.stringify({
                    event: 'hero_respawn',
                    hero_id: respawnHeroId,
                    lives,
                    position: { row: position.row, col: position.col },
                  }),
                )
              },
              sendHeroDefeat(defeatHeroId: string) {
                if (ws.readyState !== WebSocket.OPEN) return
                ws.send(JSON.stringify({ event: 'hero_defeat', hero_id: defeatHeroId }))
              },
              close() {
                ws.close()
              },
            })
          }
          handlers.onMapJoined?.(
            payload.heroes,
            Array.isArray(payload.zombies) ? payload.zombies : undefined,
          )
          return
        }
        if (
          payload.event === 'zombie_move' &&
          typeof payload.zombie_id === 'string' &&
          payload.to &&
          typeof payload.to.row === 'number' &&
          typeof payload.to.col === 'number' &&
          typeof payload.seq === 'number'
        ) {
          handlers.onZombieMove?.({
            zombie_id: payload.zombie_id,
            to: payload.to,
            facing: payload.facing,
            step_duration_ms: payload.step_duration_ms,
            seq: payload.seq,
          })
          return
        }
        if (
          payload.event === 'hero_move' &&
          typeof payload.hero_id === 'string' &&
          payload.position &&
          typeof payload.position.row === 'number' &&
          typeof payload.position.col === 'number'
        ) {
          handlers.onHeroMove?.(payload.hero_id, payload.position)
          return
        }
        if (payload.event === 'hero_left' && typeof payload.hero_id === 'string') {
          handlers.onHeroLeft?.(payload.hero_id)
          return
        }
        if (
          payload.event === 'hero_victory' &&
          typeof payload.hero_id === 'string' &&
          payload.position &&
          typeof payload.position.row === 'number' &&
          typeof payload.position.col === 'number'
        ) {
          handlers.onHeroVictory?.(payload.hero_id, payload.position)
          return
        }
        if (
          payload.event === 'hero_victory_ack' &&
          typeof payload.hero_id === 'string' &&
          payload.position &&
          typeof payload.position.row === 'number' &&
          typeof payload.position.col === 'number'
        ) {
          handlers.onHeroVictoryAck?.(payload.hero_id, payload.position)
          return
        }
        if (
          payload.event === 'hero_downed' &&
          typeof payload.hero_id === 'string' &&
          typeof payload.lives === 'number' &&
          payload.position &&
          typeof payload.position.row === 'number' &&
          typeof payload.position.col === 'number'
        ) {
          handlers.onHeroDowned?.(payload.hero_id, payload.lives, payload.position)
          return
        }
        if (
          payload.event === 'hero_defeat' &&
          typeof payload.hero_id === 'string' &&
          payload.position &&
          typeof payload.position.row === 'number' &&
          typeof payload.position.col === 'number'
        ) {
          handlers.onHeroDefeat?.(payload.hero_id, payload.position)
        }
      } catch {
        /* ignore malformed */
      }
    }

    ws.onerror = () => fail('WebSocket error')
    ws.onclose = () => {
      if (!settled) fail('WebSocket closed before map_joined')
    }
  })
}