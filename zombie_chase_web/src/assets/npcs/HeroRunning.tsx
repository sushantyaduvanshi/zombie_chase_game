import { loadingHero, npcStepStyle, type HeroNpc } from '../../game/npcs'
import styles from './npcs.module.css'
import { HeroSword } from './HeroSword'

export type HeroRunningProps = {
  npc?: HeroNpc
}

export function HeroRunning({ npc = loadingHero }: HeroRunningProps) {
  return (
    <svg
      className={styles.npcSvg}
      style={npcStepStyle(npc)}
      viewBox="0 0 80 100"
      role="img"
      aria-label="Hero running"
    >
      <g className={styles.npcBob}>
        <ellipse cx="40" cy="96" rx="22" ry="4" className={styles.shadow} />
        <g className={styles.legBack}>
          <rect x="34" y="58" width="8" height="28" rx="3" className={styles.heroLeg} />
          <rect x="32" y="82" width="12" height="6" rx="2" className={styles.heroFoot} />
        </g>
        <g className={styles.armBack}>
          <rect x="48" y="32" width="6" height="22" rx="3" className={styles.heroLimb} />
          <HeroSword />
        </g>
        <rect x="28" y="34" width="24" height="28" rx="6" className={styles.heroTorso} />
        <circle cx="40" cy="24" r="14" className={styles.heroHead} />
        <path d="M 28 18 Q 40 8 52 18 Q 40 14 28 18" className={styles.heroHair} />
        <circle cx="35" cy="22" r="2" className={styles.heroEye} />
        <circle cx="45" cy="22" r="2" className={styles.heroEye} />
        <g className={styles.legFront}>
          <rect x="38" y="58" width="8" height="28" rx="3" className={styles.heroLeg} />
          <rect x="36" y="82" width="12" height="6" rx="2" className={styles.heroFoot} />
        </g>
        <g className={styles.armFront}>
          <rect x="26" y="32" width="6" height="22" rx="3" className={styles.heroLimb} />
        </g>
      </g>
    </svg>
  )
}