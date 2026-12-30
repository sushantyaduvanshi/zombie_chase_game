import type { CSSProperties } from 'react'
import { HeroDead } from '../../assets/npcs/HeroDead'
import { resolveAssetUrl } from '../../api/resolveAssetUrl'
import type { GridPosition, NpcAppearanceDto } from '../../api/types'
import { gridToAnchorStyle } from '../../game/map/mapGridLayout'
import styles from './GameMapView.module.css'

export type HeroCorpseOverlayProps = {
  position: GridPosition
  mapWidth: number
  mapHeight: number
  appearance: NpcAppearanceDto
  spriteStyle: CSSProperties
}

export function HeroCorpseOverlay({
  position,
  mapWidth,
  mapHeight,
  appearance,
  spriteStyle,
}: HeroCorpseOverlayProps) {
  return (
    <div
      className={styles.heroCorpse}
      style={gridToAnchorStyle(position, mapWidth, mapHeight)}
    >
      <div className={`${styles.entitySprite} ${styles.heroCorpseFade}`} style={spriteStyle}>
        {appearance.dead_url ? (
          <img
            className={styles.entitySpriteImage}
            src={resolveAssetUrl(appearance.dead_url)}
            alt=""
            draggable={false}
          />
        ) : (
          <HeroDead />
        )}
      </div>
    </div>
  )
}