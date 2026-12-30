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

    let pongTimer: ReturnType<typeof setTimeout>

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

export type MapWebSocketHandlers = {
  onMapJoined?: (heroes: MapPresenceHero[]) => void
  onHeroMove?: (heroId: string, position: GridPosition) => void
  onHeroLeft?: (heroId: string) => void
}

export type GameWebSocket = {
  sendHeroMove: (heroId: string, position: GridPosition) => void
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
          hero_id?: string
          position?: GridPosition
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
              close() {
                ws.close()
              },
            })
          }
          handlers.onMapJoined?.(payload.heroes)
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