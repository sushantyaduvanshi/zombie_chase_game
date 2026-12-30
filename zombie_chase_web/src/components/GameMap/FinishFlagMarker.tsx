import type { CSSProperties } from 'react'
import type { GridPosition } from '../../api/types'
import { gridToCellCornerStyle } from '../../game/map/mapGridLayout'
import styles from './GameMapView.module.css'

export type FinishFlagMarkerProps = {
  position: GridPosition
  mapWidth: number
  mapHeight: number
}

export function FinishFlagMarker({ position, mapWidth, mapHeight }: FinishFlagMarkerProps) {
  const style: CSSProperties = {
    ...gridToCellCornerStyle(position, mapWidth, mapHeight, 'topRight'),
    zIndex: 3,
  }

  return (
    <div className={styles.finishFlagMarker} style={style} aria-hidden="true">
      <svg viewBox="0 0 24 32" className={styles.finishFlagSvg}>
        <rect x="2" y="4" width="2.5" height="26" fill="#5c4a32" />
        <path d="M4.5 6 L20 10 L4.5 14 Z" fill="#e85d5d" stroke="#8b2020" strokeWidth="0.6" />
      </svg>
    </div>
  )
}