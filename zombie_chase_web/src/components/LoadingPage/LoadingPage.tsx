import { useMemo } from 'react'
import { HeroRunning, RunningZombie } from '../../assets/npcs'
import { loadingHero, loadingZombie, npcDashScrollStyle } from '../../game/npcs'
import { buildChaseTrackAnimation } from './chaseTrackAnimation'
import styles from './LoadingPage.module.css'

export type LoadingPageProps = {
  message?: string
}

export function LoadingPage({ message = 'Loading...' }: LoadingPageProps) {
  const chase = useMemo(
    () => buildChaseTrackAnimation(loadingHero, loadingZombie),
    [],
  )

  return (
    <div className={styles.page}>
      <style>{chase.css}</style>
      <div className={styles.vignette} aria-hidden="true" />
      <header className={styles.header}>
        <h1 className={styles.title}>Zombie Chase</h1>
        <p className={styles.tagline}>They&apos;re behind you. Keep moving.</p>
      </header>
      <div
        className={styles.track}
        style={{ ...npcDashScrollStyle(loadingHero), ...chase.trackStyle }}
        aria-hidden="true"
      >
        <div
          className={`${styles.trackRunner} ${styles.chaserRunner} ${styles.zombieChaseRunner}`}
          style={chase.zombieRunnerStyle}
        >
          <div className={styles.chaser}>
            <RunningZombie npc={loadingZombie} />
          </div>
        </div>
        <div
          className={`${styles.trackRunner} ${styles.leaderRunner} ${styles.heroChaseRunner}`}
          style={chase.heroRunnerStyle}
        >
          <div className={styles.leader}>
            <HeroRunning npc={loadingHero} />
          </div>
        </div>
      </div>
      <p className={styles.message}>{message}</p>
    </div>
  )
}