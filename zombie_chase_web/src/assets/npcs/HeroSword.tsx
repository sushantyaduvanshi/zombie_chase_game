import styles from './npcs.module.css'

/** Sword held in the hero's right hand (side-view, facing right). */
export function HeroSword() {
  return (
    <g className={styles.sword} aria-hidden="true">
      <rect x="49" y="46" width="4" height="9" rx="1" className={styles.swordHilt} />
      <rect x="46.5" y="44" width="9" height="2.5" rx="0.5" className={styles.swordGuard} />
      <path
        d="M 51 44 L 55 10 L 53 9 L 49 44 Z"
        className={styles.swordBlade}
      />
    </g>
  )
}
