import { useEffect, useMemo, type CSSProperties } from 'react'
import type { GridPosition, MapDto } from '../../api/types'
import { heroNpcFromDto } from '../../game/map/bootstrapToNpc'
import { gridToAnchorStyle } from '../../game/map/mapGridLayout'
import { cellSpriteSizePx, resolveNpcScaleRatio } from '../../game/map/resolveNpcScale'
import { normalizeNpcAppearance } from '../../game/map/npcAppearanceDefaults'
import { DEATH_FADE_MS, REMOTE_OUTCOME_FADE_MS } from '../../game/heroLifeTiming'
import type { MapCellMetrics } from '../../hooks/useMapCellMetrics'
import type { RemoteHeroPhase } from '../../hooks/useRemoteHeroes'
import { resolveRemoteHeroRenderState } from '../../game/npcs/npcRenderState'
import { useSmoothedGridPosition } from '../../hooks/useSmoothedGridPosition'
import { HeroCorpseOverlay } from './HeroCorpseOverlay'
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
  onDownedFadeComplete?: (heroId: string) => void
}

export function RemoteHeroEntity({
  heroId,
  position,
  phase,
  map,
  cellMetrics,
  stepIntervalMs,
  onFadeComplete,
  onDownedFadeComplete,
}: RemoteHeroEntityProps) {
  const isPlaying = phase === 'playing'
  const { position: displayPosition, isMoving, facing } = useSmoothedGridPosition(
    position,
    stepIntervalMs,
  )

  const anchorPosition = isPlaying ? displayPosition : position

  const npc = useMemo(
    () =>
      heroNpcFromDto({
        id: heroId,
        kind: 'hero',
        walk_speed: 1,
        max_lives: 1,
        lives: 1,
        position: anchorPosition,
        appearance: { visual_id: 'hero_default', scale_ratio: 1.0 },
      }),
    [heroId, anchorPosition.row, anchorPosition.col],
  )
  const scaleRatio = resolveNpcScaleRatio(map, npc.appearance)
  const spritePx = cellSpriteSizePx(cellMetrics, scaleRatio)
  const spriteStyle: CSSProperties = {
    ['--map-cell-size' as string]: `${spritePx}px`,
  }
  const appearance = normalizeNpcAppearance('hero', { visual_id: 'hero_default' })

  useEffect(() => {
    if (phase !== 'downed') return
    const timer = window.setTimeout(() => {
      onDownedFadeComplete?.(heroId)
    }, DEATH_FADE_MS)
    return () => window.clearTimeout(timer)
  }, [phase, heroId, onDownedFadeComplete])

  if (phase === 'awaitingRespawn') {
    return null
  }

  if (phase === 'downed') {
    return (
      <HeroCorpseOverlay
        position={position}
        mapWidth={map.width}
        mapHeight={map.height}
        appearance={appearance}
        spriteStyle={spriteStyle}
        heroNpc={npc}
      />
    )
  }

  const entityClass = [
    styles.heroEntity,
    isPlaying ? styles.heroStepTransition : '',
    phase === 'won' ? styles.remoteHeroWonFade : '',
    phase === 'lost' ? styles.remoteHeroLostFade : '',
  ]
    .filter(Boolean)
    .join(' ')

  const outcomeFadeMs = REMOTE_OUTCOME_FADE_MS
  const renderState = resolveRemoteHeroRenderState({
    phase,
    isMoving: isPlaying && isMoving,
  })

  return (
    <div
      className={entityClass}
      onAnimationEnd={() => {
        if (phase === 'won' || phase === 'lost') {
          onFadeComplete?.(heroId)
        }
      }}
      style={{
        ...gridToAnchorStyle(anchorPosition, map.width, map.height, {
          flipHorizontal: isPlaying && facing === 'left',
        }),
        ['--npc-step-transition-ms' as string]: `${stepIntervalMs}ms`,
        ...(phase === 'won' || phase === 'lost'
          ? { ['--remote-outcome-fade-ms' as string]: `${outcomeFadeMs}ms` }
          : {}),
      }}
      title={heroId}
    >
      <div className={styles.entitySprite} style={spriteStyle}>
        <NpcMapRenderer appearance={appearance} state={renderState} npc={npc} />
      </div>
      {phase === 'won' ? (
        <span className={styles.remoteHeroWinnerBadge}>Winner</span>
      ) : phase === 'lost' ? (
        <span className={styles.remoteHeroLostBadge}>Lost</span>
      ) : (
        <span className={styles.remoteHeroLabel}>{heroId}</span>
      )}
    </div>
  )
}