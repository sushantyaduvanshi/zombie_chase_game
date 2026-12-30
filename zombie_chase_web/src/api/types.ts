export type GridPosition = {
  row: number
  col: number
}

export const NPC_SCALE_RATIO_MIN = 0.2
export const NPC_SCALE_RATIO_MAX = 5.0
export const DEFAULT_NPC_SCALE_RATIO = 0.85

export type MapRenderingDto = {
  npc_scale_ratio: number
}

export type NpcAppearanceDto = {
  visual_id: string
  idle_url?: string | null
  run_url?: string | null
  dead_url?: string | null
  scale_ratio?: number | null
}

export type MapDto = {
  id: string
  name: string
  image_url: string
  width: number
  height: number
  grid: number[][]
  finish: GridPosition
  rendering?: MapRenderingDto
}

export type HeroNpcDto = {
  id: string
  kind: 'hero'
  walk_speed: number
  max_lives: number
  lives: number
  position: GridPosition
  appearance?: NpcAppearanceDto
}

export type ZombieMovementMode = 'random' | 'chase_hero'

export type ZombieNpcDto = {
  id: string
  kind: 'zombie'
  walk_speed: number
  position: GridPosition
  movement_mode?: ZombieMovementMode
  appearance?: NpcAppearanceDto
}

export type NpcInstanceDto = HeroNpcDto | ZombieNpcDto

export type NpcsDto = {
  hero: HeroNpcDto
  npcs: NpcInstanceDto[]
}

export type HeroSpawnTemplateDto = {
  walk_speed: number
  max_lives: number
  position: GridPosition
  appearance?: NpcAppearanceDto
}

export type SpawnTemplatesDto = {
  hero: HeroSpawnTemplateDto
  npcs: NpcInstanceDto[]
}

export type GameBootstrapDto = {
  map: MapDto
  spawn_templates: SpawnTemplatesDto
}

export type GamePlayDto = {
  map: MapDto
  npcs: NpcsDto
}

export type HeroSessionResponse = {
  hero_id: string
  hero_name: string
  map_id: string
  room_id: string
  status: 'active' | 'finished' | 'abandoned'
  lives: number
  max_lives: number
  walk_speed: number
  position: GridPosition
  appearance?: NpcAppearanceDto
  npcs: NpcsDto
}