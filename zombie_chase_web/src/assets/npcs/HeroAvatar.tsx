import { useId, type CSSProperties } from 'react'
import { loadingHero, npcStepStyle, type HeroNpc } from '../../game/npcs'
import type { HeroRenderState } from '../../game/npcs/npcRenderState'
import styles from './gameChar.module.css'

export type HeroAvatarProps = {
  state: HeroRenderState
  npc?: HeroNpc
  lookTiltDeg?: number
  /** Fixed size, no bob animations (loader). */
  preview?: boolean
}

export function HeroAvatar({
  state,
  npc = loadingHero,
  lookTiltDeg = 0,
  preview = false,
}: HeroAvatarProps) {
  const uid = useId().replace(/:/g, '')
  const armorGrad = `armorGrad-${uid}`
  const goldGrad = `goldGrad-${uid}`
  const swordGrad = `swordGrad-${uid}`

  const svgStyle: CSSProperties = {
    ...npcStepStyle(npc),
    ['--look-tilt' as string]: `${lookTiltDeg}deg`,
  }

  const stateClass =
    state === 'walking'
      ? styles.walking
      : state === 'attacking'
        ? styles.attacking
        : state === 'hurt'
          ? styles.hurt
          : state === 'dead'
            ? styles.dead
            : styles.idle

  return (
    <svg
      className={`${styles.npcSvg} ${styles.gameChar} ${styles.hero} ${stateClass} ${preview ? styles.previewMode : ''}`}
      style={svgStyle}
      viewBox="0 0 100 120"
      role="img"
      aria-label={`Hero ${state}`}
    >
      <defs>
        <linearGradient id={armorGrad} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4A90E2" />
          <stop offset="100%" stopColor="#1B3B6F" />
        </linearGradient>
        <linearGradient id={goldGrad} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F5A623" />
          <stop offset="100%" stopColor="#B87333" />
        </linearGradient>
        <linearGradient id={swordGrad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="60%" stopColor="#D1E8FF" />
          <stop offset="100%" stopColor="#7099C2" />
        </linearGradient>
      </defs>

      <ellipse className={styles.shadow} cx="50" cy="102" rx="22" ry="6" />

      {state === 'idle' && (
      <g className={styles.stateBody}>
        <path d="M35,38 Q15,65 24,90 Q40,90 42,65 Z" fill="#C0392B" />
        <path d="M38,38 Q22,60 28,88 Q40,88 42,65 Z" fill="#962D22" />
        <rect x="36" y="80" width="9" height="22" rx="4" fill="#2C3E50" />
        <rect x="55" y="80" width="9" height="22" rx="4" fill="#2C3E50" />
        <path d="M33,96 h12 v6 h-12 z M53,96 h12 v6 h-12 z" fill="#1B3B6F" />
        <rect
          x="35"
          y="45"
          width="30"
          height="38"
          rx="8"
          fill={`url(#${armorGrad})`}
          stroke="#1B3B6F"
          strokeWidth="2"
        />
        <path d="M42,45 h16 v18 h-16 z" fill="#1F4E88" />
        <circle cx="50" cy="54" r="3" fill={`url(#${goldGrad})`} />
        <circle cx="50" cy="28" r="15" fill="#FAD7A0" />
        <path
          d="M34,22 C34,10 66,10 66,22 C66,32 34,32 34,22 Z"
          fill={`url(#${armorGrad})`}
          stroke="#112233"
          strokeWidth="2"
        />
        <path
          d="M42,8 L36,18 M58,8 L64,18"
          stroke={`url(#${goldGrad})`}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="45" cy="26" r="1.5" fill="#222" />
        <circle cx="55" cy="26" r="1.5" fill="#222" />
        <path
          d="M47,32 Q50,35 53,32"
          fill="none"
          stroke="#222"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M30,48 Q22,62 28,72"
          fill="none"
          stroke={`url(#${armorGrad})`}
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M70,48 Q78,62 72,72"
          fill="none"
          stroke={`url(#${armorGrad})`}
          strokeWidth="8"
          strokeLinecap="round"
        />
        <g transform="translate(68, 30) rotate(20)">
          <rect
            x="-2"
            y="-35"
            width="6"
            height="42"
            rx="2"
            fill={`url(#${swordGrad})`}
            stroke="#2C3E50"
            strokeWidth="1.5"
          />
          <path d="M-6,7 h14 v3 h-14 z" fill={`url(#${goldGrad})`} />
          <rect x="-1" y="10" width="4" height="12" rx="1" fill="#333" />
        </g>
      </g>
      )}

      {state === 'walking' && (
      <g className={styles.stateBody}>
        <path d="M32,38 Q5,62 18,85 Q35,85 38,62 Z" fill="#C0392B" />
        <g transform="rotate(-15, 40, 75)">
          <rect x="36" y="75" width="8" height="26" rx="4" fill="#1B3B6F" />
          <path d="M34,95 h11 v6 h-11 z" fill="#112233" />
        </g>
        <g transform="rotate(20, 58, 75)">
          <rect x="54" y="75" width="8" height="26" rx="4" fill="#2C3E50" />
          <path d="M53,95 h11 v6 h-11 z" fill="#112233" />
        </g>
        <rect
          x="35"
          y="42"
          width="30"
          height="38"
          rx="8"
          fill={`url(#${armorGrad})`}
          stroke="#1B3B6F"
          strokeWidth="2"
        />
        <g transform="translate(2, -1)">
          <circle cx="50" cy="26" r="15" fill="#FAD7A0" />
          <path
            d="M34,20 C34,8 66,8 66,20 C66,30 34,30 34,20 Z"
            fill={`url(#${armorGrad})`}
            stroke="#112233"
            strokeWidth="2"
          />
          <circle cx="47" cy="24" r="1.5" fill="#222" />
          <circle cx="56" cy="24" r="1.5" fill="#222" />
        </g>
        <g transform="translate(62, 52) rotate(45)">
          <rect
            x="-2"
            y="-35"
            width="5"
            height="42"
            rx="2"
            fill={`url(#${swordGrad})`}
            stroke="#2C3E50"
            strokeWidth="1.5"
          />
          <path d="M-6,7 h14 v3 h-14 z" fill={`url(#${goldGrad})`} />
          <rect x="-1" y="10" width="4" height="12" rx="1" fill="#333" />
        </g>
      </g>
      )}

      {state === 'attacking' && (
      <g className={styles.stateBody}>
        <rect
          x="35"
          y="45"
          width="30"
          height="38"
          rx="8"
          fill={`url(#${armorGrad})`}
          stroke="#1B3B6F"
          strokeWidth="2"
        />
        <rect x="36" y="80" width="9" height="22" rx="4" fill="#2C3E50" />
        <rect x="55" y="80" width="9" height="22" rx="4" fill="#2C3E50" />
        <circle cx="50" cy="28" r="15" fill="#FAD7A0" />
        <path
          d="M34,22 C34,10 66,10 66,22 C66,32 34,32 34,22 Z"
          fill={`url(#${armorGrad})`}
          stroke="#112233"
          strokeWidth="2"
        />
        <g transform="translate(55, 40) rotate(75)">
          <rect
            x="-2"
            y="-40"
            width="7"
            height="48"
            rx="2"
            fill={`url(#${swordGrad})`}
            stroke="#2C3E50"
            strokeWidth="1.5"
          />
          <path
            d="M-8,-2 h20 v4 h-20 z"
            fill="rgba(255,255,255,0.35)"
            transform="rotate(-15)"
          />
        </g>
      </g>
      )}

      {state === 'hurt' && (
      <g className={styles.stateBody}>
        <rect
          x="35"
          y="45"
          width="30"
          height="38"
          rx="8"
          fill={`url(#${armorGrad})`}
          stroke="#e74c3c"
          strokeWidth="3"
        />
        <rect x="36" y="80" width="9" height="22" rx="4" fill="#2C3E50" />
        <rect x="55" y="80" width="9" height="22" rx="4" fill="#2C3E50" />
        <circle cx="50" cy="28" r="15" fill="#FAD7A0" />
        <path
          d="M34,22 C34,10 66,10 66,22 C66,32 34,32 34,22 Z"
          fill={`url(#${armorGrad})`}
          stroke="#112233"
          strokeWidth="2"
        />
        <path
          d="M42,8 L36,18 M58,8 L64,18"
          stroke={`url(#${goldGrad})`}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <g transform="translate(68, 55) rotate(60)">
          <rect x="-2" y="-30" width="5" height="35" rx="2" fill="#BDC3C7" />
        </g>
      </g>
      )}

      {state === 'dead' && (
        <g className={styles.stateBody}>
          <ellipse cx="50" cy="102" rx="22" ry="4" className={styles.shadow} />
          <g transform="translate(40 54) rotate(-78) translate(-40 -54)">
            <rect x="28" y="46" width="24" height="10" rx="4" fill="#34495E" stroke="#1B3B6F" />
            <circle cx="18" cy="51" r="10" fill="#E0B880" />
            <path d="M10 44 Q 18 36 26 44 Q 18 42 10 44" fill="#7F8C8D" />
            <rect x="50" y="48" width="14" height="5" rx="2" fill="#2C3E50" />
            <rect x="48" y="50" width="18" height="4" rx="1" fill="#1B3B6F" />
            <rect x="56" y="44" width="12" height="4" rx="2" fill="#2C3E50" />
            <rect x="54" y="45" width="16" height="3" rx="1" fill="#1B3B6F" />
            <rect x="8" y="49" width="10" height="4" rx="2" fill="#4a5f7a" />
            <rect x="52" y="49" width="6" height="4" rx="2" fill="#4a5f7a" />
            <g transform="translate(8, 58) rotate(-55)">
              <rect x="-2" y="-28" width="4" height="32" rx="1" fill="#BDC3C7" />
              <rect x="-5" y="2" width="10" height="2.5" fill="#D4AC0D" />
            </g>
            <path d="M14,38 Q10,28 16,22 Q18,30 14,38" fill="rgba(200,230,255,0.55)" />
          </g>
        </g>
      )}
    </svg>
  )
}