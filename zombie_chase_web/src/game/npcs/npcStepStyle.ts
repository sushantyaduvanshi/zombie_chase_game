import type { CSSProperties } from 'react'
import type { Npc } from './Npc'

export function npcStepStyle(npc: Npc): CSSProperties {
  return {
    ['--npc-step-duration' as string]: `${npc.getStepDurationSeconds()}s`,
  }
}