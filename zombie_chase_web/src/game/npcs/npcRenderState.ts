export type HeroLifePhase = 'playing' | 'dying' | 'game_over'

export type RemoteHeroPhase =
  | 'playing'
  | 'downed'
  | 'awaitingRespawn'
  | 'won'
  | 'lost'

export type HeroRenderState =
  | 'idle'
  | 'walking'
  | 'attacking'
  | 'hurt'
  | 'dead'

export type ZombieRenderState =
  | 'idle'
  | 'shuffling'
  | 'attacking'
  | 'stunned'
  | 'disintegrating'

export type ZombieCosmeticOverlay = 'attacking' | 'stunned' | 'disintegrating'

export type ResolveHeroInput = {
  phase: HeroLifePhase
  isMoving: boolean
  hurtUntil: number
  attackUntil: number
  now?: number
}

export type ResolveRemoteHeroInput = {
  phase: RemoteHeroPhase
  isMoving: boolean
}

export type ResolveZombieInput = {
  isMoving: boolean
  cosmeticOverlay: ZombieCosmeticOverlay | null
}

export function resolveHeroRenderState({
  phase,
  isMoving,
  hurtUntil,
  attackUntil,
  now = Date.now(),
}: ResolveHeroInput): HeroRenderState {
  if (now < hurtUntil) return 'hurt'
  if (phase === 'dying') return 'dead'
  if (now < attackUntil) return 'attacking'
  if (isMoving) return 'walking'
  return 'idle'
}

export function resolveRemoteHeroRenderState({
  phase,
  isMoving,
}: ResolveRemoteHeroInput): HeroRenderState {
  if (phase === 'downed' || phase === 'awaitingRespawn' || phase === 'lost') return 'dead'
  if (isMoving) return 'walking'
  return 'idle'
}

export function resolveZombieRenderState({
  isMoving,
  cosmeticOverlay,
}: ResolveZombieInput): ZombieRenderState {
  if (cosmeticOverlay === 'disintegrating') return 'disintegrating'
  if (cosmeticOverlay === 'stunned') return 'stunned'
  if (cosmeticOverlay === 'attacking') return 'attacking'
  if (isMoving) return 'shuffling'
  return 'idle'
}

export function heroStateCssClass(state: HeroRenderState): string {
  return state
}

export function zombieStateCssClass(state: ZombieRenderState): string {
  return state
}