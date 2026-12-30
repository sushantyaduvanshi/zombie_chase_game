import type { NpcAppearanceDto, ZombieMovementMode } from '../../api/types'
import { Npc, type NpcStats } from './Npc'

const DEFAULT_ZOMBIE_STATS: NpcStats = {
  walkSpeed: 0.50,
}

export type ZombieNpcConfig = Partial<NpcStats> & {
  movementMode?: ZombieMovementMode
  appearance?: NpcAppearanceDto
}

export class ZombieNpc extends Npc {
  readonly kind = 'zombie' as const
  readonly stats: NpcStats
  readonly movementMode: ZombieMovementMode
  readonly appearance: NpcAppearanceDto

  constructor(config: ZombieNpcConfig = {}) {
    super()
    const { movementMode = 'random', appearance, ...stats } = config
    this.stats = { ...DEFAULT_ZOMBIE_STATS, ...stats }
    this.movementMode = movementMode
    this.appearance = appearance ?? { visual_id: 'zombie_default' }
  }
}