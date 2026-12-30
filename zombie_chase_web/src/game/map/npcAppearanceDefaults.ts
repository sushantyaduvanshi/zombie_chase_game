import type { NpcAppearanceDto } from '../../api/types'
import type { NpcKind } from '../npcs/Npc'

export function defaultAppearanceForKind(kind: NpcKind): NpcAppearanceDto {
  return {
    visual_id: kind === 'hero' ? 'hero_default' : 'zombie_default',
  }
}

export function normalizeNpcAppearance(
  kind: NpcKind,
  appearance?: NpcAppearanceDto | null,
): NpcAppearanceDto {
  if (!appearance?.visual_id) {
    return defaultAppearanceForKind(kind)
  }
  return {
    visual_id: appearance.visual_id,
    idle_url: appearance.idle_url ?? null,
    run_url: appearance.run_url ?? null,
    dead_url: appearance.dead_url ?? null,
    scale_ratio: appearance.scale_ratio ?? null,
  }
}