import { loadingZombie, npcStepStyle, type ZombieNpc } from '../../game/npcs'
import styles from './npcs.module.css'

export type RunningZombieProps = {
  npc?: ZombieNpc
}

export function RunningZombie({ npc = loadingZombie }: RunningZombieProps) {
  return (
    <svg
      className={styles.npcSvg}
      style={npcStepStyle(npc)}
      viewBox="0 0 80 100"
      role="img"
      aria-label="Running zombie"
    >
      <g className={styles.npcBob}>
        <ellipse cx="40" cy="96" rx="22" ry="4" className={styles.shadow} />
        <g className={styles.legBack}>
          <rect x="34" y="58" width="8" height="28" rx="3" className={styles.zombieLimb} />
          <rect x="32" y="82" width="12" height="6" rx="2" className={styles.zombieFoot} />
        </g>
        <g className={styles.armBack}>
          <rect x="48" y="32" width="6" height="22" rx="3" className={styles.zombieLimb} />
        </g>
        <rect x="28" y="34" width="24" height="28" rx="6" className={styles.zombieTorso} />
        <circle cx="40" cy="24" r="14" className={styles.zombieHead} />
        <circle cx="35" cy="22" r="2.5" className={styles.zombieEye} />
        <circle cx="45" cy="22" r="2.5" className={styles.zombieEye} />
        <path
          d="M 33 30 Q 40 34 47 30"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={styles.zombieMouth}
        />
        <g className={styles.legFront}>
          <rect x="38" y="58" width="8" height="28" rx="3" className={styles.zombieLimb} />
          <rect x="36" y="82" width="12" height="6" rx="2" className={styles.zombieFoot} />
        </g>
        <g className={styles.armFront}>
          <rect x="26" y="32" width="6" height="22" rx="3" className={styles.zombieLimb} />
        </g>
      </g>
    </svg>
  )
}