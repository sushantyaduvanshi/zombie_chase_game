import type { CSSProperties } from 'react'
import type { HeroNpc } from '../../game/npcs/HeroNpc'
import type { ZombieNpc } from '../../game/npcs/ZombieNpc'

/** Seconds after hero starts before zombie begins moving. */
export const ZOMBIE_CHASE_DELAY_SECONDS = 0.45

/** Hold both off-screen right before the next loop. */
export const CHASE_END_PAUSE_SECONDS = 0.3

const KEYFRAME_STEPS = 50

function travelTransform(progress: number): string {
  const clamped = Math.min(1, Math.max(0, progress))
  if (clamped <= 0) {
    return 'translateX(0)'
  }
  if (clamped >= 1) {
    return 'translateX(calc(28rem + 5rem))'
  }
  return `translateX(calc((28rem + 5rem) * ${clamped.toFixed(5)}))`
}

function heroProgressAt(elapsedSeconds: number, heroTrackSeconds: number): number {
  if (elapsedSeconds <= 0) return 0
  if (elapsedSeconds >= heroTrackSeconds) return 1
  return elapsedSeconds / heroTrackSeconds
}

function zombieProgressAt(
  elapsedSeconds: number,
  startDelaySeconds: number,
  zombieTrackSeconds: number,
): number {
  if (elapsedSeconds < startDelaySeconds) return 0
  const running = elapsedSeconds - startDelaySeconds
  if (running >= zombieTrackSeconds) return 1
  return running / zombieTrackSeconds
}

export type ChaseTrackAnimation = {
  css: string
  totalCycleSeconds: number
  trackStyle: CSSProperties
  /** Inline styles so animation names match injected @keyframes (CSS Modules hashes `animation`). */
  heroRunnerStyle: CSSProperties
  zombieRunnerStyle: CSSProperties
}

/** One loop: hero runs the track, zombie starts after a delay at its own speed, then brief pause and repeat. */
export function buildChaseTrackAnimation(
  hero: HeroNpc,
  zombie: ZombieNpc,
): ChaseTrackAnimation {
  const heroTrackSeconds = hero.getTrackDurationSeconds()
  const zombieTrackSeconds = zombie.getTrackDurationSeconds()
  const totalCycleSeconds =
    ZOMBIE_CHASE_DELAY_SECONDS + zombieTrackSeconds + CHASE_END_PAUSE_SECONDS

  let heroKeyframes = ''
  let zombieKeyframes = ''

  for (let i = 0; i <= KEYFRAME_STEPS; i++) {
    const percent = (i / KEYFRAME_STEPS) * 100
    const elapsed = (percent / 100) * totalCycleSeconds
    const heroProgress = heroProgressAt(elapsed, heroTrackSeconds)
    const zombieProgress = zombieProgressAt(
      elapsed,
      ZOMBIE_CHASE_DELAY_SECONDS,
      zombieTrackSeconds,
    )
    heroKeyframes += `  ${percent}% { transform: ${travelTransform(heroProgress)}; }\n`
    zombieKeyframes += `  ${percent}% { transform: ${travelTransform(zombieProgress)}; }\n`
  }

  const css = `@keyframes loadingChaseHero {
${heroKeyframes}}

@keyframes loadingChaseZombie {
${zombieKeyframes}}
`

  const timing = `${totalCycleSeconds}s linear infinite`
  return {
    css,
    totalCycleSeconds,
    trackStyle: {
      ['--chase-cycle-duration' as string]: `${totalCycleSeconds}s`,
    },
    heroRunnerStyle: {
      animation: `loadingChaseHero ${timing}`,
    },
    zombieRunnerStyle: {
      animation: `loadingChaseZombie ${timing}`,
    },
  }
}