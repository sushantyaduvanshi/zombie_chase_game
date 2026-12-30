import type { CSSProperties } from 'react'
import { resolveAssetUrl } from '../../api/resolveAssetUrl'
import type { GridPosition, NpcAppearanceDto } from '../../api/types'
import type { HeroNpc } from '../../game/npcs/HeroNpc'
import { gridToAnchorStyle } from '../../game/map/mapGridLayout'
import { NpcMapRenderer } from './NpcMapRenderer'
import styles from './GameMapView.module.css'

export type HeroCorpseOverlayProps = {
  position: GridPosition
  mapWidth: number
  mapHeight: number
  appearance: NpcAppearanceDto
  spriteStyle: CSSProperties
  heroNpc: HeroNpc
}

export function HeroCorpseOverlay({
  position,
  mapWidth,
  mapHeight,
  appearance,
  spriteStyle,
  heroNpc,
}: HeroCorpseOverlayProps) {
  const useDeadUrl = Boolean(appearance.dead_url)

  return (
    <div
      className={styles.heroCorpse}
      style={gridToAnchorStyle(position, mapWidth, mapHeight)}
    >
      <div className={`${styles.entitySprite} ${styles.heroCorpseFade}`} style={spriteStyle}>
        {useDeadUrl ? (
          <img
            className={styles.entitySpriteImage}
            src={resolveAssetUrl(appearance.dead_url!)}
            alt=""
            draggable={false}
          />
        ) : (
          <NpcMapRenderer appearance={appearance} state="dead" npc={heroNpc} />
        )}
      </div>
    </div>
  )
}