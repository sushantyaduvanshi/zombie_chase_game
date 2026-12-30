import { HeroNpc } from './HeroNpc'
import { ZombieNpc } from './ZombieNpc'

export const loadingHero = new HeroNpc()

/** Loader-only zombie pace; gameplay uses {@link ZombieNpc} defaults unless overridden. */
export const loadingZombie = new ZombieNpc({ walkSpeed: 0.7 })