import { useCallback, useState, type CSSProperties } from 'react'
import type { MapDto, NpcInstanceDto, GridPosition } from '../../api/types'
import { heroNpcFromDto, zombieNpcFromDto } from '../../game/map/bootstrapToNpc'
import { gridToAnchorStyle } from '../../game/map/mapGridLayout'
import {
  cellSpriteSizePx,
  resolveNpcScaleRatio,
} from '../../game/map/resolveNpcScale'
import { normalizeNpcAppearance } from '../../game/map/npcAppearanceDefaults'
import type { MapCellMetrics } from '../../hooks/useMapCellMetrics'
import { useZombieGridMovement } from '../../hooks/useZombieGridMovement'
import { NpcMapRenderer } from './NpcMapRenderer'
import styles from './GameMapView.module.css'

export type MapNpcEntityProps = {
  instance: NpcInstanceDto
  map: MapDto
  heroPosition: GridPosition
  playable: boolean
  zombiesEnabled: boolean
  cellMetrics: MapCellMetrics
  onZombiePositionChange?: (id: string, position: GridPosition) => void
}

export function MapNpcEntity({
  instance,
  map,
  heroPosition,
  playable,
  zombiesEnabled,
  cellMetrics,
  onZombiePositionChange,
}: MapNpcEntityProps) {
  const [position, setPosition] = useState<GridPosition>(instance.position)
  const onPositionChange = useCallback(
    (next: GridPosition) => {
      setPosition(next)
      if (instance.kind === 'zombie') {
        onZombiePositionChange?.(instance.id, next)
      }
    },
    [instance.id, instance.kind, onZombiePositionChange],
  )

  if (instance.kind === 'hero') {
    const npc = heroNpcFromDto(instance)
    const scaleRatio = resolveNpcScaleRatio(map, npc.appearance)
    const spritePx = cellSpriteSizePx(cellMetrics, scaleRatio)
    const spriteStyle: CSSProperties = {
      ['--map-cell-size' as string]: `${spritePx}px`,
    }
    const appearance = normalizeNpcAppearance('hero', instance.appearance)

    return (
      <div
        className={styles.heroEntity}
        style={gridToAnchorStyle(position, map.width, map.height)}
      >
        <div className={styles.entitySprite} style={spriteStyle}>
          <NpcMapRenderer appearance={appearance} isMoving={false} npc={npc} />
        </div>
      </div>
    )
  }

  const zombieNpc = zombieNpcFromDto(instance)
  const zombieStepIntervalMs = Math.max(
    200,
    Math.round(zombieNpc.getStepDurationSeconds() * 1000),
  )
  const zombieScaleRatio = resolveNpcScaleRatio(map, zombieNpc.appearance)
  const zombieSpritePx = cellSpriteSizePx(cellMetrics, zombieScaleRatio)
  const zombieSpriteStyle: CSSProperties = {
    ['--map-cell-size' as string]: `${zombieSpritePx}px`,
  }
  const appearance = normalizeNpcAppearance('zombie', instance.appearance)

  const { isMoving, facing } = useZombieGridMovement({
    grid: map.grid,
    position,
    heroPosition,
    onPositionChange,
    enabled: playable && zombiesEnabled,
    stepIntervalMs: zombieStepIntervalMs,
    movementMode: zombieNpc.movementMode,
  })

  const zombieEntityClass = [styles.zombieEntity, styles.zombieStepTransition]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      className={zombieEntityClass}
      style={{
        ...gridToAnchorStyle(position, map.width, map.height, {
          flipHorizontal: facing === 'left',
        }),
        ['--npc-step-transition-ms' as string]: `${zombieStepIntervalMs}ms`,
      }}
    >
      <div className={styles.entitySprite} style={zombieSpriteStyle}>
        <NpcMapRenderer
          appearance={appearance}
          isMoving={isMoving}
          npc={zombieNpc}
        />
      </div>
    </div>
  )
}