import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import { resolveAssetUrl } from '../../api/resolveAssetUrl'
import { createGameplayStrategy } from '../../gameplay/createGameplayStrategy'
import type { GamePlayMode } from '../../gameplay/types'
import type {
  GameBootstrapDto,
  GamePlayDto,
  GridPosition,
  HeroSessionResponse,
  NpcsDto,
} from '../../api/types'
import { heroNpcFromDto } from '../../game/map/bootstrapToNpc'
import { gridToAnchorStyle, mapGridTemplateStyle } from '../../game/map/mapGridLayout'
import {
  cellSpriteSizePx,
  resolveNpcScaleRatio,
} from '../../game/map/resolveNpcScale'
import { normalizeNpcAppearance } from '../../game/map/npcAppearanceDefaults'
import { useGridDebugMode } from '../../hooks/useGridDebugMode'
import { resolveHeroRenderState } from '../../game/npcs/npcRenderState'
import { useHeroAttackCosmetic } from '../../hooks/useHeroAttackCosmetic'
import { useHeroGridMovement } from '../../hooks/useHeroGridMovement'
import { useHeroLifeState } from '../../hooks/useHeroLifeState'
import { useMapCellMetrics } from '../../hooks/useMapCellMetrics'
import { useMultiplayerPresence } from '../../hooks/useMultiplayerPresence'
import { RemoteHeroEntity } from './RemoteHeroEntity'
import { useWinCondition } from '../../hooks/useWinCondition'
import { FinishFlagMarker } from './FinishFlagMarker'
import { GridDebugOverlay } from './GridDebugOverlay'
import { HeroCorpseOverlay } from './HeroCorpseOverlay'
import { MapNpcEntity } from './MapNpcEntity'
import { NpcMapRenderer } from './NpcMapRenderer'
import { StartMarker } from './StartMarker'
import styles from './GameMapView.module.css'

export type GameMapViewProps = {
  bootstrap: GameBootstrapDto
  playState: GamePlayDto
  gameMode: GamePlayMode
  session: HeroSessionResponse | null
  runEpoch: number
  playable?: boolean
  onRequestReplay?: () => void
  onRequestRejoin?: () => void
}

function initialZombiePositions(npcs: NpcsDto): Record<string, GridPosition> {
  const out: Record<string, GridPosition> = {}
  for (const instance of npcs.npcs) {
    if (instance.kind === 'zombie') {
      out[instance.id] = { row: instance.position.row, col: instance.position.col }
    }
  }
  return out
}

export function GameMapView({
  bootstrap,
  playState,
  gameMode,
  session,
  runEpoch,
  playable = false,
  onRequestReplay,
  onRequestRejoin,
}: GameMapViewProps) {
  const multiplayerEnabled = gameMode === 'multiplayer'
  const resetKey = multiplayerEnabled ? session?.hero_id ?? `mp-${runEpoch}` : `solo-${runEpoch}`
  const { map } = playState
  const [npcs, setNpcs] = useState<NpcsDto>(playState.npcs)
  const heroDto = npcs.hero
  const heroNpc = heroNpcFromDto(heroDto)
  const stageRef = useRef<HTMLDivElement>(null)
  const spawnPosition = useMemo<GridPosition>(
    () => ({
      row: playState.npcs.hero.position.row,
      col: playState.npcs.hero.position.col,
    }),
    [
      playState.npcs.hero.position.row,
      playState.npcs.hero.position.col,
      resetKey,
    ],
  )

  const [heroPosition, setHeroPosition] = useState<GridPosition>(heroDto.position)
  const [zombiePositions, setZombiePositions] = useState<Record<string, GridPosition>>(() =>
    initialZombiePositions(playState.npcs),
  )
  const [npcSessionKey, setNpcSessionKey] = useState(0)

  useEffect(() => {
    setNpcs(playState.npcs)
    setHeroPosition(playState.npcs.hero.position)
    setZombiePositions(initialZombiePositions(playState.npcs))
    setNpcSessionKey((k) => k + 1)
  }, [playState, resetKey])

  const onHeroPositionChange = useCallback((next: GridPosition) => {
    setHeroPosition(next)
  }, [])

  const onRespawn = useCallback((position: GridPosition) => {
    setHeroPosition(position)
  }, [])

  const onZombiePositionChange = useCallback((id: string, position: GridPosition) => {
    setZombiePositions((prev) => ({ ...prev, [id]: position }))
  }, [])

  const gameplayStrategy = useMemo(() => createGameplayStrategy(gameMode), [gameMode])

  const syncHeroState = useCallback(
    (body: { lives?: number; position?: GridPosition }) => {
      if (!multiplayerEnabled) return
      gameplayStrategy.syncHeroState({ bootstrap, session, playState }, session?.hero_id, body)
    },
    [multiplayerEnabled, gameplayStrategy, bootstrap, session, playState],
  )

  const lifeWsRef = useRef({
    sendHeroDowned: (_heroId: string, _lives: number, _at: GridPosition) => {},
    sendHeroRespawn: (_heroId: string, _lives: number, _position: GridPosition) => {},
    sendHeroDefeat: (_heroId: string) => {},
  })

  const life = useHeroLifeState({
    initialLives: heroDto.lives,
    maxLives: heroDto.max_lives,
    spawnPosition,
    heroPosition,
    zombiePositions,
    playable,
    onRespawn,
    onDeath: (at, livesRemaining) => {
      syncHeroState({ lives: livesRemaining, position: at })
      if (multiplayerEnabled && session?.hero_id) {
        lifeWsRef.current.sendHeroDowned(session.hero_id, livesRemaining, at)
      }
    },
    onRespawnSynced: (position, livesRemaining) => {
      syncHeroState({ lives: livesRemaining, position })
      if (multiplayerEnabled && session?.hero_id) {
        lifeWsRef.current.sendHeroRespawn(session.hero_id, livesRemaining, position)
      }
    },
  })

  const { hasWon } = useWinCondition({
    finish: map.finish,
    heroPosition,
    playable,
    lifePhase: life.phase,
  })

  const movementActive = life.movementEnabled && !hasWon
  const zombiesActive = life.zombiesEnabled && !hasWon

  /** While dead, do not lure chase zombies to the corpse tile. */
  const zombieChaseTarget = useMemo(
    () => (life.phase === 'playing' ? heroPosition : spawnPosition),
    [life.phase, heroPosition, spawnPosition],
  )

  const handlePlayAgain = useCallback(() => {
    if (onRequestReplay) {
      onRequestReplay()
      return
    }
    onRequestRejoin?.()
  }, [onRequestReplay, onRequestRejoin])

  const {
    remoteHeroEntries,
    authoritativeZombiesById,
    authoritativeZombiePositions,
    sendHeroVictory,
    sendHeroDowned,
    sendHeroRespawn,
    sendHeroDefeat,
    removeRemoteHero,
    markRemoteAwaitingRespawn,
  } = useMultiplayerPresence({
    enabled: multiplayerEnabled && playable,
    authoritativeZombies: zombiesActive,
    mapId: session?.map_id,
    heroId: session?.hero_id,
    heroPosition,
    sendMoves: movementActive,
  })

  lifeWsRef.current.sendHeroDowned = sendHeroDowned
  lifeWsRef.current.sendHeroRespawn = sendHeroRespawn
  lifeWsRef.current.sendHeroDefeat = sendHeroDefeat

  const victoryNotifiedRef = useRef(false)
  const defeatNotifiedRef = useRef(false)

  useEffect(() => {
    victoryNotifiedRef.current = false
    defeatNotifiedRef.current = false
  }, [runEpoch, session?.hero_id])

  useEffect(() => {
    if (!multiplayerEnabled || !hasWon || !session?.hero_id) return
    if (victoryNotifiedRef.current) return
    victoryNotifiedRef.current = true
    sendHeroVictory(session.hero_id)
  }, [multiplayerEnabled, hasWon, session?.hero_id, sendHeroVictory])

  useEffect(() => {
    if (!multiplayerEnabled || life.phase !== 'game_over' || !session?.hero_id) return
    if (defeatNotifiedRef.current) return
    defeatNotifiedRef.current = true
    sendHeroDefeat(session.hero_id)
  }, [multiplayerEnabled, life.phase, session?.hero_id, sendHeroDefeat])

  useEffect(() => {
    if (!multiplayerEnabled) return
    if (Object.keys(authoritativeZombiePositions).length === 0) return
    setZombiePositions((prev) => ({ ...prev, ...authoritativeZombiePositions }))
  }, [multiplayerEnabled, authoritativeZombiePositions])

  const heroStepIntervalMs = Math.max(
    180,
    Math.round(heroNpc.getStepDurationSeconds() * 1000),
  )

  const showGridDebug = useGridDebugMode(playable)
  const cellMetrics = useMapCellMetrics(stageRef, map.width, map.height)

  const heroScaleRatio = resolveNpcScaleRatio(map, heroNpc.appearance)
  const heroSpritePx = cellSpriteSizePx(cellMetrics, heroScaleRatio)
  const heroAppearance = normalizeNpcAppearance('hero', heroDto.appearance)

  const { isMoving: heroMoving, facing: heroFacing } = useHeroGridMovement({
    grid: map.grid,
    position: heroPosition,
    onPositionChange: onHeroPositionChange,
    enabled: movementActive,
    stepIntervalMs: heroStepIntervalMs,
  })

  const heroLookTiltDeg = useMemo(() => {
    const zombies = Object.values(zombiePositions)
    if (zombies.length === 0) return 0
    let nearest = zombies[0]
    let best = Math.abs(nearest.col - heroPosition.col) + Math.abs(nearest.row - heroPosition.row)
    for (const z of zombies) {
      const d = Math.abs(z.col - heroPosition.col) + Math.abs(z.row - heroPosition.row)
      if (d < best) {
        best = d
        nearest = z
      }
    }
    const delta = nearest.col - heroPosition.col
    if (delta === 0) return 0
    return Math.sign(delta) * 4
  }, [heroPosition.col, heroPosition.row, zombiePositions])

  const mapNpcInstances = useMemo(() => npcs.npcs, [npcs.npcs])

  const gridTemplate = mapGridTemplateStyle(map.width, map.height)

  const heroEntityClass = [styles.heroEntity, styles.heroStepTransition]
    .filter(Boolean)
    .join(' ')

  const heroSpriteStyle: CSSProperties = {
    ['--map-cell-size' as string]: `${heroSpritePx}px`,
  }

  const showHeroSprite = playable && life.showHeroSprite
  const heroAttackUntil = useHeroAttackCosmetic(
    showHeroSprite && life.phase === 'playing' && movementActive,
  )

  const heroRenderStateLive = useMemo(
    () =>
      resolveHeroRenderState({
        phase: life.phase,
        isMoving: heroMoving,
        hurtUntil: life.hurtUntil,
        attackUntil: heroAttackUntil,
      }),
    [life.phase, life.hurtUntil, heroMoving, heroAttackUntil],
  )

  return (
    <div
      className={styles.mapRoot}
      style={{ aspectRatio: `${map.width} / ${map.height}` }}
      tabIndex={playable && life.phase === 'playing' && !hasWon ? 0 : undefined}
    >
      {playable && (
        <div className={styles.livesHud} aria-live="polite">
          Lives: {life.lives} / {life.maxLives}
        </div>
      )}
      <div className={styles.mapGridStage} ref={stageRef}>
        <img
          className={styles.mapImage}
          src={resolveAssetUrl(map.image_url)}
          alt={map.name}
          draggable={false}
        />
        {showGridDebug && (
          <div className={styles.gridDebugLayer} style={gridTemplate}>
            <GridDebugOverlay grid={map.grid} />
          </div>
        )}
        <div className={styles.entityLayer}>
          <StartMarker position={spawnPosition} mapWidth={map.width} mapHeight={map.height} />
          <FinishFlagMarker position={map.finish} mapWidth={map.width} mapHeight={map.height} />
          {playable &&
            multiplayerEnabled &&
            remoteHeroEntries.map(([id, state]) => (
              <RemoteHeroEntity
                key={`remote-${id}`}
                heroId={id}
                position={state.position}
                phase={state.phase}
                map={map}
                cellMetrics={cellMetrics}
                stepIntervalMs={heroStepIntervalMs}
                onFadeComplete={removeRemoteHero}
                onDownedFadeComplete={markRemoteAwaitingRespawn}
              />
            ))}
          {mapNpcInstances.map((instance) => (
            <MapNpcEntity
              key={`${instance.id}-${npcSessionKey}`}
              instance={instance}
              map={map}
              heroPosition={zombieChaseTarget}
              playable={playable}
              zombiesEnabled={zombiesActive}
              cellMetrics={cellMetrics}
              authoritative={
                instance.kind === 'zombie' && multiplayerEnabled
                  ? (authoritativeZombiesById[instance.id] ?? {
                      networkPosition: instance.position,
                      stepDurationMs: Math.max(
                        200,
                        Math.round(
                          (0.35 /
                            (instance.walk_speed && instance.walk_speed > 0
                              ? instance.walk_speed
                              : 0.5)) *
                            1000,
                        ),
                      ),
                      facing: 'right' as const,
                    })
                  : undefined
              }
              onZombiePositionChange={
                multiplayerEnabled ? undefined : onZombiePositionChange
              }
            />
          ))}
          {life.showCorpse && life.deathPosition && (
            <HeroCorpseOverlay
              position={life.deathPosition}
              mapWidth={map.width}
              mapHeight={map.height}
              appearance={heroAppearance}
              spriteStyle={heroSpriteStyle}
              heroNpc={heroNpc}
            />
          )}
          {showHeroSprite && (
            <div
              className={heroEntityClass}
              style={{
                ...gridToAnchorStyle(heroPosition, map.width, map.height, {
                  flipHorizontal: heroFacing === 'left',
                }),
                ['--npc-step-transition-ms' as string]: `${heroStepIntervalMs}ms`,
              }}
            >
              <div className={styles.entitySprite} style={heroSpriteStyle}>
                <NpcMapRenderer
                  appearance={heroAppearance}
                  state={heroRenderStateLive}
                  npc={heroNpc}
                  lookTiltDeg={heroLookTiltDeg}
                />
              </div>
            </div>
          )}
        </div>
      </div>
      {playable && hasWon && (
        <div className={styles.winOverlay} role="dialog" aria-modal="true">
          <div className={styles.winPanel}>
            <h2 className={styles.winTitle}>You win!</h2>
            <p className={styles.winText}>You reached the finish.</p>
            <button type="button" className={styles.winButton} onClick={handlePlayAgain}>
              Play again
            </button>
          </div>
        </div>
      )}
      {playable && life.phase === 'game_over' && (
        <div className={styles.gameOverOverlay} role="dialog" aria-modal="true">
          <div className={styles.gameOverPanel}>
            <h2 className={styles.gameOverTitle}>You were caught</h2>
            <p className={styles.gameOverText}>No lives left.</p>
            <button type="button" className={styles.gameOverButton} onClick={handlePlayAgain}>
              Play again
            </button>
          </div>
        </div>
      )}
    </div>
  )
}