import type { CSSProperties } from 'react'
import type { GridPosition } from '../../api/types'
import { gridToCellCornerStyle } from '../../game/map/mapGridLayout'
import styles from './GameMapView.module.css'

export type StartMarkerProps = {
  position: GridPosition
  mapWidth: number
  mapHeight: number
}

export function StartMarker({ position, mapWidth, mapHeight }: StartMarkerProps) {
  const style: CSSProperties = {
    ...gridToCellCornerStyle(position, mapWidth, mapHeight, 'bottomLeft'),
    zIndex: 2,
  }

  return (
    <div className={styles.startMarker} style={style} aria-label="Start">
      <span className={styles.startMarkerLabel}>START</span>
    </div>
  )
}