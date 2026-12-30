import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { HeroSessionError, fetchHeroSession } from '../api/fetchHeroSession'
import { mergePlayState } from '../api/mergePlayState'
import { verifyWebSocketReady, waitForBootstrapReady } from '../api/waitForServerReady'
import { createGameplayStrategy } from '../gameplay/createGameplayStrategy'
import type { GamePlayMode } from '../gameplay/types'
import type { GameBootstrapDto, GamePlayDto, HeroSessionResponse } from '../api/types'

export type BootstrapPhase =
  | 'loading'
  | 'modeSelect'
  | 'transition'
  | 'join'
  | 'sessionLoading'
  | 'ready'
  | 'error'

export function useServerBootstrap() {
  const [phase, setPhase] = useState<BootstrapPhase>('loading')
  const [gameMode, setGameMode] = useState<GamePlayMode | null>(null)
  const [bootstrap, setBootstrap] = useState<GameBootstrapDto | null>(null)
  const [playState, setPlayState] = useState<GamePlayDto | null>(null)
  const [session, setSession] = useState<HeroSessionResponse | null>(null)
  const [joinError, setJoinError] = useState<string | null>(null)
  const [wsError, setWsError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [runEpoch, setRunEpoch] = useState(0)
  const runId = useRef(0)

  const strategy = useMemo(
    () => (gameMode ? createGameplayStrategy(gameMode) : null),
    [gameMode],
  )

  const run = useCallback(async () => {
    const id = ++runId.current
    setPhase('loading')
    setGameMode(null)
    setBootstrap(null)
    setPlayState(null)
    setSession(null)
    setJoinError(null)
    setWsError(null)
    setError(null)
    try {
      const result = await waitForBootstrapReady()
      if (id !== runId.current) return
      setBootstrap(result.bootstrap)
      setPhase('modeSelect')
    } catch (e) {
      if (id !== runId.current) return
      const message = e instanceof Error ? e.message : 'Failed to connect to server'
      setError(message)
      setPhase('error')
    }
  }, [])

  useEffect(() => {
    void run()
  }, [run])

  const selectMode = useCallback(
    async (mode: GamePlayMode) => {
      if (!bootstrap) return
      setGameMode(mode)
      setJoinError(null)
      setWsError(null)

      const modeStrategy = createGameplayStrategy(mode)
      if (mode === 'solo') {
        setSession(null)
        setPlayState(modeStrategy.initialPlayState(bootstrap))
        setPhase('transition')
        return
      }

      setPlayState(null)
      setSession(null)
      try {
        await verifyWebSocketReady()
        setPhase('transition')
      } catch (e) {
        const message =
          e instanceof Error ? e.message : 'WebSocket is not available'
        setWsError(message)
        setGameMode(null)
        setPhase('modeSelect')
      }
    },
    [bootstrap],
  )

  const finishTransition = useCallback(() => {
    if (gameMode === 'solo') {
      setPhase('ready')
      return
    }
    setPhase('join')
  }, [gameMode])

  const startSession = useCallback(
    async (heroName: string) => {
      if (!bootstrap || gameMode !== 'multiplayer') return
      setJoinError(null)
      setPhase('sessionLoading')
      try {
        const created = await fetchHeroSession(heroName, bootstrap.map.id)
        setSession(created)
        setPlayState(mergePlayState(bootstrap, created))
        setRunEpoch((n) => n + 1)
        setPhase('ready')
      } catch (e) {
        if (e instanceof HeroSessionError && e.status === 409) {
          setJoinError('That hero name is already in an active match.')
        } else {
          const message = e instanceof Error ? e.message : 'Could not start session'
          setJoinError(message)
        }
        setPhase('join')
      }
    },
    [bootstrap, gameMode],
  )

  const restartJoin = useCallback((errorMessage?: string | null) => {
    setPlayState(null)
    setSession(null)
    setJoinError(errorMessage ?? null)
    if (gameMode === 'multiplayer') {
      setPhase('join')
    }
  }, [gameMode])

  const replay = useCallback(async () => {
    if (!bootstrap || !gameMode || !strategy) {
      restartJoin()
      return
    }

    if (gameMode === 'solo') {
      const result = await strategy.replay({ bootstrap, session: null, playState })
      if (result.ok) {
        setPlayState(result.playState)
        setSession(null)
        if (result.bumpEpoch) setRunEpoch((n) => n + 1)
        setPhase('ready')
      }
      return
    }

    setJoinError(null)
    setPhase('sessionLoading')
    const result = await strategy.replay({ bootstrap, session, playState })
    if (result.ok === false) {
      setSession(null)
      setPlayState(null)
      if (result.needsJoin) {
        restartJoin(result.joinError)
      }
      return
    }
    setPlayState(result.playState)
    setSession(result.session)
    if (result.bumpEpoch) setRunEpoch((n) => n + 1)
    setPhase('ready')
  }, [bootstrap, gameMode, strategy, session, playState, restartJoin])

  const retry = useCallback(() => {
    void run()
  }, [run])

  return {
    phase,
    gameMode,
    bootstrap,
    playState,
    session,
    runEpoch,
    joinError,
    wsError,
    error,
    selectMode,
    finishTransition,
    startSession,
    restartJoin,
    replay,
    retry,
  }
}