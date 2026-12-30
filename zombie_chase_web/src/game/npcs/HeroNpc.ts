import type { NpcAppearanceDto } from '../../api/types'
import { Npc, type NpcStats } from './Npc'

const DEFAULT_HERO_STATS: NpcStats = {
  walkSpeed: 1.0,
}

export type HeroNpcConfig = Partial<NpcStats> & {
  appearance?: NpcAppearanceDto
}

export class HeroNpc extends Npc {
  readonly kind = 'hero' as const
  readonly stats: NpcStats
  readonly appearance: NpcAppearanceDto

  constructor(config: HeroNpcConfig = {}) {
    super()
    const { appearance, ...stats } = config
    this.stats = { ...DEFAULT_HERO_STATS, ...stats }
    this.appearance = appearance ?? { visual_id: 'hero_default' }
  }
}