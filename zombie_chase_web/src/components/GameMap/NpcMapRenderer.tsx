import type { ComponentType } from 'react'
import {
  HeroRunning,
  HeroStanding,
  RunningZombie,
  ZombieStanding,
} from '../../assets/npcs'
import { resolveAssetUrl } from '../../api/resolveAssetUrl'
import type { NpcAppearanceDto } from '../../api/types'
import type { HeroNpc } from '../../game/npcs/HeroNpc'
import type { Npc } from '../../game/npcs/Npc'
import type { ZombieNpc } from '../../game/npcs/ZombieNpc'
import styles from './GameMapView.module.css'

type BuiltinVisualEntry = {
  Idle: ComponentType<{ npc?: Npc }>
  Run: ComponentType<{ npc?: Npc }>
}

const BUILTIN_VISUALS: Record<string, BuiltinVisualEntry> = {
  hero_default: {
    Idle: HeroStanding as ComponentType<{ npc?: Npc }>,
    Run: HeroRunning as ComponentType<{ npc?: Npc }>,
  },
  zombie_default: {
    Idle: ZombieStanding as ComponentType<{ npc?: Npc }>,
    Run: RunningZombie as ComponentType<{ npc?: Npc }>,
  },
}

export type NpcMapRendererProps = {
  appearance: NpcAppearanceDto
  isMoving: boolean
  npc: HeroNpc | ZombieNpc
}

export function NpcMapRenderer({ appearance, isMoving, npc }: NpcMapRendererProps) {
  const url = isMoving ? appearance.run_url : appearance.idle_url
  if (url) {
    return (
      <img
        className={styles.entitySpriteImage}
        src={resolveAssetUrl(url)}
        alt=""
        draggable={false}
      />
    )
  }

  const builtin = BUILTIN_VISUALS[appearance.visual_id]
  if (!builtin) {
    return null
  }

  const Visual = isMoving ? builtin.Run : builtin.Idle
  return <Visual npc={npc} />
}