import type { HeroSessionResponse } from './types'

const REQUEST_TIMEOUT_MS = 10_000

export class HeroSessionError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function fetchHeroSession(
  heroName: string,
  mapId: string,
): Promise<HeroSessionResponse> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const res = await fetch('/api/heroes/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ heroName, mapId }),
    })
    if (!res.ok) {
      let detail = `Hero session failed (${res.status})`
      try {
        const body = (await res.json()) as { detail?: string }
        if (typeof body.detail === 'string') detail = body.detail
      } catch {
        /* ignore */
      }
      throw new HeroSessionError(res.status, detail)
    }
    return (await res.json()) as HeroSessionResponse
  } finally {
    window.clearTimeout(timeout)
  }
}