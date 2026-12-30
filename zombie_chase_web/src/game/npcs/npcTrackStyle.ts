import type { CSSProperties } from 'react'
import type { Npc } from './Npc'

export function npcTrackStyle(npc: Npc): CSSProperties {
  return {
    ['--npc-track-duration' as string]: `${npc.getTrackDurationSeconds()}s`,
  }
}

/** Ground dash marks scroll in sync with hero pace on the loading track. */
export function npcDashScrollStyle(npc: Npc): CSSProperties {
  const baseDashSeconds = 0.6
  return {
    ['--dash-scroll-duration' as string]: `${baseDashSeconds / npc.stats.walkSpeed}s`,
  }
}