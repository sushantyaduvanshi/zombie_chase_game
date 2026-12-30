import type { GridPosition } from './types'

export async function patchHero(
  heroId: string,
  body: {
    lives?: number
    position?: GridPosition
    status?: 'active' | 'finished' | 'abandoned'
  },
): Promise<void> {
  const res = await fetch(`/api/heroes/${encodeURIComponent(heroId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    throw new Error(`Hero patch failed (${res.status})`)
  }
}