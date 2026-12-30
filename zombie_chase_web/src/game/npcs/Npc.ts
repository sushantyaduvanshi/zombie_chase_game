export type NpcKind = 'hero' | 'zombie'

export type NpcStats = {
  /** Unitless multiplier; 1 = baseline step cycle. */
  walkSpeed: number
}

export const BASE_STEP_SECONDS = 0.35

/** Baseline seconds for one full pass across the loading track at walkSpeed 1. */
export const BASE_TRACK_SECONDS = 4

export abstract class Npc {
  abstract readonly kind: NpcKind
  abstract readonly stats: NpcStats

  /** Seconds for one full walk/run step cycle (bob + limbs). */
  getStepDurationSeconds(): number {
    return BASE_STEP_SECONDS / this.stats.walkSpeed
  }

  /** Seconds for one full pass across the loading track (higher walkSpeed = faster trip). */
  getTrackDurationSeconds(): number {
    return BASE_TRACK_SECONDS / this.stats.walkSpeed
  }
}