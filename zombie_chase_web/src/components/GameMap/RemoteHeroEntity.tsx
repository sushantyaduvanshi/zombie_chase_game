import { useMemo, type CSSProperties } from 'react'
import type { GridPosition, MapDto } from '../../api/types'
import { heroNpcFromDto } from '../../game/map/bootstrapToNpc'
import { gridToAnchorStyle } from '../../game/map/mapGridLayout'
import { cellSpriteSizePx, resolveNpcScaleRatio } from '../../game/map/resolveNpcScale'
import { normalizeNpcAppearance } from '../../game/map/npcAppearanceDefaults'
import type { MapCellMetrics } from '../../hooks/useMapCellMetrics'
import type { RemoteHeroPhase } from '../../hooks/useRemoteHeroes'
import { useSmoothedGridPosition } from '../../hooks/useSmoothedGridPosition'
import { NpcMapRenderer } from './NpcMapRenderer'
import styles from './GameMapView.module.css'

export type RemoteHeroEntityProps = {
  heroId: string
  position: GridPosition
  phase: RemoteHeroPhase
  map: MapDto
  cellMetrics: MapCellMetrics
  stepIntervalMs: number
  onFadeComplete?: (heroId: string) => void
}

export function RemoteHeroEntity({
  heroId,
  position,
  phase,
  map,
  cellMetrics,
  stepIntervalMs,
  onFadeComplete,
}: RemoteHeroEntityProps) {
  const { position: displayPosition, isMoving, facing } = useSmoothedGridPosition(
    position,
    stepIntervalMs,
  )

  const npc = useMemo(
    () =>
      heroNpcFromDto({
    id: heroId,
    kind: 'hero',
    walk_speed: 1,
    max_lives: 1,
    lives: 1,
        position: displayPosition,
        appearance: { visual_id: 'hero_default', scale_ratio: 1.0 },
      }),
    [heroId, displayPosition.row, displayPosition.col],
  )
  const scaleRatio = resolveNpcScaleRatio(map, npc.appearance)
  const spritePx = cellSpriteSizePx(cellMetrics, scaleRatio)
  const spriteStyle: CSSProperties = {
    ['--map-cell-size' as string]: `${spritePx}px`,
  }
  const appearance = normalizeNpcAppearance('hero', { visual_id: 'hero_default' })

  const entityClass = [
    styles.heroEntity,
    styles.heroStepTransition,
    phase === 'won' ? styles.remoteHeroWonFade : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      className={entityClass}
      onAnimationEnd={() => {
        if (phase === 'won') onFadeComplete?.(heroId)
      }}
      style={{
        ...gridToAnchorStyle(displayPosition, map.width, map.height, {
          flipHorizontal: facing === 'left',
        }),
        ['--npc-step-transition-ms' as string]: `${stepIntervalMs}ms`,
      }}
      title={heroId}
    >
      <div className={styles.entitySprite} style={spriteStyle}>
        <NpcMapRenderer appearance={appearance} isMoving={isMoving} npc={npc} />
      </div>
      {phase === 'won' ? (
        <span className={styles.remoteHeroWinnerBadge}>Winner</span>
      ) : (
        <span className={styles.remoteHeroLabel}>{heroId}</span>
      )}
    </div>
  )
}