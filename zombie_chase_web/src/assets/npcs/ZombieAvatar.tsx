import { useId, type CSSProperties } from 'react'
import { loadingZombie, npcStepStyle, type ZombieNpc } from '../../game/npcs'
import type { ZombieRenderState } from '../../game/npcs/npcRenderState'
import styles from './gameChar.module.css'

export type ZombieAvatarProps = {
  state: ZombieRenderState
  npc?: ZombieNpc
  /** Reddish tint when chase_hero and within activation range. */
  chaseTint?: boolean
  preview?: boolean
}

export function ZombieAvatar({
  state,
  npc = loadingZombie,
  chaseTint = false,
  preview = false,
}: ZombieAvatarProps) {
  const uid = useId().replace(/:/g, '')
  const fleshGrad = `zFlesh-${uid}`
  const rotGrad = `zRot-${uid}`

  const svgStyle: CSSProperties = npcStepStyle(npc)

  const stateClass =
    state === 'shuffling'
      ? styles.shuffling
      : state === 'attacking'
        ? styles.attacking
        : state === 'stunned'
          ? styles.stunned
          : state === 'disintegrating'
            ? styles.disintegrating
            : styles.idle

  const head = (tilt = 0) => (
    <g transform={`rotate(${tilt}, 50, 26)`}>
      <circle cx="50" cy="26" r="14" fill={`url(#${fleshGrad})`} stroke="#3d5234" strokeWidth="1.5" />
      <circle cx="45" cy="24" r="2.5" fill="#1a1510" />
      <circle cx="55" cy="24" r="2.5" fill="#c0392b" />
      <path
        d="M 43 32 Q 50 36 57 31"
        fill="none"
        stroke="#2a2018"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </g>
  )

  return (
    <svg
      className={`${styles.npcSvg} ${styles.gameChar} ${styles.zombie} ${stateClass} ${chaseTint ? styles.chaseTint : ''} ${preview ? styles.previewMode : ''}`}
      style={svgStyle}
      viewBox="0 0 100 120"
      role="img"
      aria-label={`Zombie ${state}`}
    >
      <defs>
        <linearGradient id={fleshGrad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6b8f5a" />
          <stop offset="100%" stopColor="#4a6340" />
        </linearGradient>
        <linearGradient id={rotGrad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5a7a4a" />
          <stop offset="100%" stopColor="#2d3d28" />
        </linearGradient>
      </defs>

      <ellipse className={styles.shadow} cx="50" cy="102" rx="22" ry="6" />

      {state === 'idle' && (
      <g className={styles.stateBody}>
        {head(4)}
        <rect
          x="33"
          y="42"
          width="34"
          height="36"
          rx="8"
          fill={`url(#${rotGrad})`}
          stroke="#3d5234"
          strokeWidth="1"
        />
        <path
          d="M22,50 Q12,65 20,78"
          fill="none"
          stroke="#4a6340"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M78,48 Q88,62 80,76"
          fill="none"
          stroke="#4a6340"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <rect x="36" y="78" width="9" height="24" rx="4" fill="#3d5234" />
        <rect x="55" y="78" width="9" height="24" rx="4" fill="#4a6340" />
        <path d="M33,96 h12 v6 h-12 z M55,96 h12 v6 h-12 z" fill="#2a3328" />
      </g>
      )}

      {state === 'shuffling' && (
      <g className={styles.stateBody}>
        {head(8)}
        <rect
          x="33"
          y="40"
          width="34"
          height="36"
          rx="8"
          fill={`url(#${rotGrad})`}
          stroke="#3d5234"
          strokeWidth="1"
        />
        <g transform="rotate(-20, 40, 78)">
          <rect x="34" y="76" width="8" height="26" rx="4" fill="#3d5234" />
          <path d="M32,96 h11 v6 h-11 z" fill="#222" />
        </g>
        <g transform="rotate(18, 60, 78)">
          <rect x="56" y="76" width="8" height="26" rx="4" fill="#4a6340" />
          <path d="M55,96 h11 v6 h-11 z" fill="#222" />
        </g>
        <path
          d="M18,52 Q8,68 16,82"
          fill="none"
          stroke="#4a6340"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M82,50 Q92,66 84,80"
          fill="none"
          stroke="#4a6340"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </g>
      )}

      {state === 'attacking' && (
      <g className={styles.stateBody}>
        {head(12)}
        <rect x="33" y="42" width="34" height="36" rx="8" fill={`url(#${rotGrad})`} />
        <path
          d="M12,55 Q2,62 8,72"
          fill="none"
          stroke="#4a6340"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M88,54 L96,58 L90,64 Z"
          fill="rgba(180,80,80,0.45)"
        />
        <rect x="38" y="78" width="9" height="22" rx="4" fill="#3d5234" />
        <rect x="52" y="78" width="9" height="22" rx="4" fill="#3d5234" />
      </g>
      )}

      {state === 'stunned' && (
      <g className={styles.stateBody}>
        {head(-10)}
        <rect x="33" y="44" width="34" height="34" rx="8" fill={`url(#${rotGrad})`} />
        <path
          d="M20,48 Q10,40 18,32"
          fill="none"
          stroke="#6b8f5a"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M80,48 Q90,38 82,30"
          fill="none"
          stroke="#6b8f5a"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <circle cx="28" cy="20" r="3" fill="#7dce82" opacity="0.7" />
        <circle cx="72" cy="22" r="2" fill="#7dce82" opacity="0.6" />
        <rect x="38" y="78" width="9" height="22" rx="4" fill="#3d5234" />
        <rect x="52" y="78" width="9" height="22" rx="4" fill="#3d5234" />
      </g>
      )}

      {state === 'disintegrating' && (
      <g className={styles.stateBody}>
        {head(0)}
        <rect x="33" y="48" width="34" height="28" rx="8" fill={`url(#${rotGrad})`} opacity="0.85" />
        <ellipse cx="50" cy="108" rx="28" ry="8" fill="rgba(60,80,50,0.5)" />
        <rect x="40" y="82" width="6" height="14" rx="2" fill="#3d5234" opacity="0.6" />
        <rect x="54" y="84" width="6" height="10" rx="2" fill="#3d5234" opacity="0.4" />
        <circle cx="42" cy="100" r="2" fill="#2a3328" opacity="0.5" />
        <circle cx="58" cy="102" r="1.5" fill="#2a3328" opacity="0.45" />
      </g>
      )}
    </svg>
  )
}