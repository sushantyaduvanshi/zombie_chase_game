import type { HeroNpcDto, ZombieNpcDto } from '../../api/types'
import { HeroNpc } from '../npcs/HeroNpc'
import { ZombieNpc } from '../npcs/ZombieNpc'
import { normalizeNpcAppearance } from './npcAppearanceDefaults'

export function heroNpcFromDto(dto: HeroNpcDto): HeroNpc {
  return new HeroNpc({
    walkSpeed: dto.walk_speed,
    appearance: normalizeNpcAppearance('hero', dto.appearance),
  })
}

export function zombieNpcFromDto(dto: ZombieNpcDto): ZombieNpc {
  return new ZombieNpc({
    walkSpeed: dto.walk_speed,
    movementMode: dto.movement_mode ?? 'random',
    appearance: normalizeNpcAppearance('zombie', dto.appearance),
  })
}