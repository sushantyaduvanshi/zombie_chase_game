import styles from './npcs.module.css'

export function ZombieStanding() {
  return (
    <svg
      className={styles.npcSvg}
      viewBox="0 0 80 100"
      role="img"
      aria-label="Zombie standing"
    >
      <ellipse cx="40" cy="96" rx="20" ry="4" fill="rgba(0,0,0,0.3)" />
      <rect x="32" y="58" width="8" height="28" rx="3" className={styles.zombieLimb} />
      <rect x="30" y="82" width="12" height="6" rx="2" className={styles.zombieFoot} />
      <rect x="40" y="58" width="8" height="28" rx="3" className={styles.zombieLimb} />
      <rect x="38" y="82" width="12" height="6" rx="2" className={styles.zombieFoot} />
      <rect x="48" y="36" width="6" height="20" rx="3" className={styles.zombieLimb} />
      <rect x="26" y="36" width="6" height="20" rx="3" className={styles.zombieLimb} />
      <rect x="28" y="34" width="24" height="28" rx="6" className={styles.zombieTorso} />
      <circle cx="40" cy="24" r="14" className={styles.zombieHead} />
      <circle cx="35" cy="24" r="2.5" className={styles.zombieEye} />
      <circle cx="45" cy="24" r="2.5" className={styles.zombieEye} />
      <path
        d="M 33 30 Q 40 34 47 30"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className={styles.zombieMouth}
      />
    </svg>
  )
}