import { loadingHero, npcStepStyle, type HeroNpc } from '../../game/npcs'
import styles from './npcs.module.css'
import { HeroSword } from './HeroSword'

export type HeroStandingProps = {
  npc?: HeroNpc
}

export function HeroStanding({ npc = loadingHero }: HeroStandingProps) {
  return (
    <svg
      className={styles.npcSvg}
      style={npcStepStyle(npc)}
      viewBox="0 0 80 100"
      role="img"
      aria-label="Hero standing"
    >
      <ellipse cx="40" cy="96" rx="20" ry="4" fill="rgba(0,0,0,0.3)" />
      <rect x="32" y="58" width="8" height="28" rx="3" className={styles.heroLeg} />
      <rect x="30" y="82" width="12" height="6" rx="2" className={styles.heroFoot} />
      <rect x="40" y="58" width="8" height="28" rx="3" className={styles.heroLeg} />
      <rect x="38" y="82" width="12" height="6" rx="2" className={styles.heroFoot} />
      <g>
        <rect x="48" y="36" width="6" height="20" rx="3" className={styles.heroLimb} />
        <HeroSword />
      </g>
      <rect x="26" y="36" width="6" height="20" rx="3" className={styles.heroLimb} />
      <rect x="28" y="34" width="24" height="28" rx="6" className={styles.heroTorso} />
      <circle cx="40" cy="24" r="14" className={styles.heroHead} />
      <path d="M 28 18 Q 40 8 52 18 Q 40 14 28 18" className={styles.heroHair} />
      <circle cx="35" cy="24" r="2" className={styles.heroEye} />
      <circle cx="45" cy="24" r="2" className={styles.heroEye} />
    </svg>
  )
}