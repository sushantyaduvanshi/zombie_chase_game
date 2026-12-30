export {
  Npc,
  BASE_STEP_SECONDS,
  BASE_TRACK_SECONDS,
  type NpcKind,
  type NpcStats,
} from './Npc'
export { HeroNpc } from './HeroNpc'
export { ZombieNpc } from './ZombieNpc'
export { loadingHero, loadingZombie } from './defaults'
export { npcStepStyle } from './npcStepStyle'
export {
  resolveHeroRenderState,
  resolveRemoteHeroRenderState,
  resolveZombieRenderState,
  type HeroRenderState,
  type ZombieRenderState,
  type HeroLifePhase,
  type RemoteHeroPhase,
} from './npcRenderState'
export { npcTrackStyle, npcDashScrollStyle } from './npcTrackStyle'