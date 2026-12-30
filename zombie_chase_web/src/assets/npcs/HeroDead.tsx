import styles from './npcs.module.css'

export function HeroDead() {
  return (
    <svg
      className={styles.npcSvg}
      viewBox="0 0 80 100"
      role="img"
      aria-label="Hero fallen"
    >
      <ellipse cx="40" cy="96" rx="20" ry="4" fill="rgba(0,0,0,0.3)" />
      <g transform="translate(40 52) rotate(-78) translate(-40 -52)">
        <rect x="28" y="44" width="24" height="10" rx="4" className={styles.heroTorso} />
        <circle cx="18" cy="49" r="10" className={styles.heroHead} />
        <path d="M 10 44 Q 18 36 26 44 Q 18 42 10 44" className={styles.heroHair} />
        <rect x="50" y="47" width="14" height="5" rx="2" className={styles.heroLeg} />
        <rect x="48" y="49" width="18" height="4" rx="1" className={styles.heroFoot} />
        <rect x="56" y="43" width="12" height="4" rx="2" className={styles.heroLeg} />
        <rect x="54" y="44" width="16" height="3" rx="1" className={styles.heroFoot} />
        <rect x="8" y="46" width="10" height="4" rx="2" className={styles.heroLimb} />
        <rect x="52" y="46" width="6" height="4" rx="2" className={styles.heroLimb} />
      </g>
    </svg>
  )
}