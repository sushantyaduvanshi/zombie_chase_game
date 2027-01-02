import { useCallback, useState, type CSSProperties } from 'react'
import type { MapDto, NpcInstanceDto, GridPosition, ZombieNpcDto } from '../../api/types'
import { heroNpcFromDto, zombieNpcFromDto } from '../../game/map/bootstrapToNpc'
import { gridToAnchorStyle } from '../../game/map/mapGridLayout'
import {
  cellSpriteSizePx,
  resolveNpcScaleRatio,
} from '../../game/map/resolveNpcScale'
import { normalizeNpcAppearance } from '../../game/map/npcAppearanceDefaults'
import type { MapCellMetrics } from '../../hooks/useMapCellMetrics'
import { AUTHORITATIVE_ZOMBIE_CATCH_UP_QUEUE } from '../../hooks/authoritativeZombieReducer'
import { useSmoothedGridPosition } from '../../hooks/useSmoothedGridPosition'
import { useZombieGridMovement } from '../../hooks/useZombieGridMovement'
import { NpcMapRenderer } from './NpcMapRenderer'
import styles from './GameMapView.module.css'

export type AuthoritativeZombieView = {
  networkPosition: GridPosition
  stepDurationMs: number
  facing: 'left' | 'right'
}

export type MapNpcEntityProps = {
  instance: NpcInstanceDto
  map: MapDto
  heroPosition: GridPosition | null
  playable: boolean
  zombiesEnabled: boolean
  cellMetrics: MapCellMetrics
  authoritative?: AuthoritativeZombieView
  onZombiePositionChange?: (id: string, position: GridPosition) => void
}

type ZombieNpcEntityProps = Omit<MapNpcEntityProps, 'instance'> & { instance: ZombieNpcDto }

function LocalZombieNpc({
  instance,
  map,
  heroPosition,
  playable,
  zombiesEnabled,
  cellMetrics,
  onZombiePositionChange,
}: ZombieNpcEntityProps) {
  const [position, setPosition] = useState<GridPosition>(instance.position)
  const onPositionChange = useCallback(
    (next: GridPosition) => {
      setPosition(next)
      onZombiePositionChange?.(instance.id, next)
    },
    [instance.id, onZombiePositionChange],
  )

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

  return (
    <ZombieNpcSprite
      position={position}
      map={map}
      appearance={appearance}
      zombieNpc={zombieNpc}
      isMoving={isMoving}
      facing={facing}
      stepIntervalMs={zombieStepIntervalMs}
      spriteStyle={zombieSpriteStyle}
    />
  )
}

function AuthoritativeZombieNpc({
  instance,
  map,
  cellMetrics,
  authoritative,
  zombiesEnabled,
}: Pick<
  ZombieNpcEntityProps,
  'instance' | 'map' | 'cellMetrics' | 'zombiesEnabled'
> & { authoritative: AuthoritativeZombieView }) {
  const zombieNpc = zombieNpcFromDto(instance)
  const zombieScaleRatio = resolveNpcScaleRatio(map, zombieNpc.appearance)
  const zombieSpritePx = cellSpriteSizePx(cellMetrics, zombieScaleRatio)
  const zombieSpriteStyle: CSSProperties = {
    ['--map-cell-size' as string]: `${zombieSpritePx}px`,
  }
  const appearance = normalizeNpcAppearance('zombie', instance.appearance)

  const { position, isMoving, facing: steppedFacing } = useSmoothedGridPosition(
    authoritative.networkPosition,
    authoritative.stepDurationMs,
    zombiesEnabled
      ? { maxQueueLength: AUTHORITATIVE_ZOMBIE_CATCH_UP_QUEUE }
      : undefined,
  )
  const facing = isMoving ? steppedFacing : authoritative.facing

  return (
    <ZombieNpcSprite
      position={position}
      map={map}
      appearance={appearance}
      zombieNpc={zombieNpc}
      isMoving={zombiesEnabled && isMoving}
      facing={facing}
      stepIntervalMs={authoritative.stepDurationMs}
      spriteStyle={zombieSpriteStyle}
    />
  )
}

function ZombieNpcSprite({
  position,
  map,
  appearance,
  zombieNpc,
  isMoving,
  facing,
  stepIntervalMs,
  spriteStyle,
}: {
  position: GridPosition
  map: MapDto
  appearance: ReturnType<typeof normalizeNpcAppearance>
  zombieNpc: ReturnType<typeof zombieNpcFromDto>
  isMoving: boolean
  facing: 'left' | 'right'
  stepIntervalMs: number
  spriteStyle: CSSProperties
}) {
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
        ['--npc-step-transition-ms' as string]: `${stepIntervalMs}ms`,
      }}
    >
      <div className={styles.entitySprite} style={spriteStyle}>
        <NpcMapRenderer
          appearance={appearance}
          isMoving={isMoving}
          npc={zombieNpc}
        />
      </div>
    </div>
  )
}

export function MapNpcEntity(props: MapNpcEntityProps) {
  const { instance, map, cellMetrics } = props

  if (instance.kind === 'hero') {
    const npc = heroNpcFromDto(instance)
    const scaleRatio = resolveNpcScaleRatio(map, npc.appearance)
    const spritePx = cellSpriteSizePx(cellMetrics, scaleRatio)
    const spriteStyle: CSSProperties = {
      ['--map-cell-size' as string]: `${spritePx}px`,
    }
    const appearance = normalizeNpcAppearance('hero', instance.appearance)
    const position = instance.position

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

  if (instance.kind !== 'zombie') {
    return null
  }

  const zombieInstance = instance

  if (props.authoritative) {
    return (
      <AuthoritativeZombieNpc
        instance={zombieInstance}
        map={map}
        cellMetrics={cellMetrics}
        authoritative={props.authoritative}
        zombiesEnabled={props.zombiesEnabled}
      />
    )
  }

  return <LocalZombieNpc {...props} instance={zombieInstance} />
}