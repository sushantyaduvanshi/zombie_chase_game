import { useCallback, useEffect, useRef, useState } from 'react'
import type { GridPosition } from '../api/types'
import { DEATH_FADE_MS } from '../game/heroLifeTiming'
import type { HeroLifePhase } from '../game/npcs/npcRenderState'
import { playNpcSfx } from '../game/audio/npcSfx'

export type { HeroLifePhase } from '../game/npcs/npcRenderState'

const HURT_FLASH_MS = 200
const RESPAWN_INVULN_MS = 1000

export type UseHeroLifeStateOptions = {
  initialLives: number
  maxLives: number
  spawnPosition: GridPosition
  heroPosition: GridPosition
  zombiePositions: Record<string, GridPosition>
  playable: boolean
  onRespawn: (position: GridPosition) => void
  onDeath?: (at: GridPosition, livesRemaining: number) => void
  onRespawnSynced?: (position: GridPosition, livesRemaining: number) => void
}

export function useHeroLifeState({
  initialLives,
  maxLives,
  spawnPosition,
  heroPosition,
  zombiePositions,
  playable,
  onRespawn,
  onDeath,
  onRespawnSynced,
}: UseHeroLifeStateOptions) {
  const [lives, setLives] = useState(initialLives)
  const [phase, setPhase] = useState<HeroLifePhase>('playing')
  const [deathPosition, setDeathPosition] = useState<GridPosition | null>(null)
  const [invulnerableUntil, setInvulnerableUntil] = useState(0)
  const [hurtUntil, setHurtUntil] = useState(0)
  const [dyingQueued, setDyingQueued] = useState(false)

  const onRespawnRef = useRef(onRespawn)
  const onRespawnSyncedRef = useRef(onRespawnSynced)
  const onDeathRef = useRef(onDeath)
  const spawnPositionRef = useRef(spawnPosition)
  onRespawnRef.current = onRespawn
  onRespawnSyncedRef.current = onRespawnSynced
  onDeathRef.current = onDeath
  spawnPositionRef.current = spawnPosition

  const resetToBootstrap = useCallback(() => {
    setLives(initialLives)
    setPhase('playing')
    setDeathPosition(null)
    setHurtUntil(0)
    setDyingQueued(false)
    setInvulnerableUntil(Date.now() + RESPAWN_INVULN_MS)
    onRespawn(spawnPosition)
  }, [initialLives, onRespawn, spawnPosition])

  const beginDying = useCallback((at: GridPosition) => {
    setDeathPosition({ row: at.row, col: at.col })
    setLives((prev) => {
      const nextLives = Math.max(0, prev - 1)
      onDeathRef.current?.(at, nextLives)
      return nextLives
    })
    setPhase('dying')
    setDyingQueued(false)
  }, [])

  const handleCaught = useCallback(
    (at: GridPosition) => {
      if (dyingQueued) return
      setDyingQueued(true)
      playNpcSfx('heroHurt')
      setHurtUntil(Date.now() + HURT_FLASH_MS)
      window.setTimeout(() => {
        beginDying(at)
        setHurtUntil(0)
      }, HURT_FLASH_MS)
    },
    [beginDying, dyingQueued],
  )

  useEffect(() => {
    if (!playable || phase !== 'playing') return
    if (Date.now() < invulnerableUntil) return

    const caught = Object.values(zombiePositions).some(
      (z) => z.row === heroPosition.row && z.col === heroPosition.col,
    )
    if (caught) {
      handleCaught(heroPosition)
    }
  }, [playable, phase, heroPosition, zombiePositions, invulnerableUntil, handleCaught])

  useEffect(() => {
    if (invulnerableUntil <= Date.now()) return
    const delay = invulnerableUntil - Date.now()
    const timer = window.setTimeout(() => setInvulnerableUntil(0), delay)
    return () => window.clearTimeout(timer)
  }, [invulnerableUntil])

  useEffect(() => {
    if (phase !== 'dying') return

    const timer = window.setTimeout(() => {
      const spawn = spawnPositionRef.current
      setLives((currentLives) => {
        if (currentLives > 0) {
          // TODO(backend): POST respawn to server webhook when WS/API exists.
          // Payload: { hero_id, map_id, spawn_cell: spawn, lives_remaining: currentLives, event: 'hero_respawn' }
          onRespawnRef.current(spawn)
          onRespawnSyncedRef.current?.(spawn, currentLives)
          setPhase('playing')
          setDeathPosition(null)
          setInvulnerableUntil(Date.now() + RESPAWN_INVULN_MS)
        } else {
          setPhase('game_over')
        }
        return currentLives
      })
    }, DEATH_FADE_MS)

    return () => window.clearTimeout(timer)
  }, [phase])

  const movementEnabled = playable && phase === 'playing' && !dyingQueued && hurtUntil <= Date.now()
  /** World keeps moving while the local hero is dying or game over; only the hero is locked out. */
  const zombiesEnabled = playable
  const showCorpse = phase === 'dying' && deathPosition !== null

  return {
    lives,
    maxLives,
    phase,
    deathPosition,
    hurtUntil,
    movementEnabled,
    zombiesEnabled,
    showCorpse,
    showHeroSprite: phase === 'playing',
    resetToBootstrap,
  }
}