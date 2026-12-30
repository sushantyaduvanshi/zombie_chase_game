import { useEffect, useMemo, useRef, useState } from 'react'
import { bootstrapPreviewPlayState } from '../../api/bootstrapPreview'
import { LoadingPage } from '../LoadingPage/LoadingPage'
import { ModeSelectScreen } from '../ModeSelect/ModeSelectScreen'
import { GameMapView } from '../GameMap/GameMapView'
import { HeroJoinOverlay } from '../GameMap/HeroJoinOverlay'
import { useServerBootstrap } from '../../hooks/useServerBootstrap'
import styles from './AppShell.module.css'

export function AppShell() {
  const {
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
  } = useServerBootstrap()
  const [mapSlideIn, setMapSlideIn] = useState(false)
  const [modeSelectBusy, setModeSelectBusy] = useState(false)
  const mapLayerRef = useRef<HTMLDivElement>(null)

  const showLoading =
    phase === 'loading' || phase === 'error' || phase === 'transition'
  const showModeSelect = phase === 'modeSelect'
  const showMap =
    bootstrap !== null &&
    gameMode !== null &&
    (phase === 'transition' ||
      phase === 'join' ||
      phase === 'sessionLoading' ||
      phase === 'ready')

  const showJoinOverlay =
    gameMode === 'multiplayer' && (phase === 'join' || phase === 'sessionLoading')
  const playable = phase === 'ready' && playState !== null && gameMode !== null

  const mapPlayState = useMemo(() => {
    if (playState) return playState
    if (
      bootstrap &&
      gameMode !== null &&
      (phase === 'join' || phase === 'sessionLoading' || phase === 'transition')
    ) {
      return bootstrapPreviewPlayState(bootstrap)
    }
    return null
  }, [bootstrap, gameMode, phase, playState])

  const handleSelectMode = (mode: 'solo' | 'multiplayer') => {
    setModeSelectBusy(true)
    void selectMode(mode).finally(() => setModeSelectBusy(false))
  }

  useEffect(() => {
    if (phase === 'transition') {
      const frame = requestAnimationFrame(() => setMapSlideIn(true))
      return () => cancelAnimationFrame(frame)
    }
    if (phase === 'loading' || phase === 'error' || phase === 'modeSelect') {
      setMapSlideIn(false)
    }
  }, [phase])

  useEffect(() => {
    if (phase !== 'transition' || !mapSlideIn) return
    const el = mapLayerRef.current
    if (!el) return

    const onEnd = (event: TransitionEvent) => {
      if (event.target !== el || event.propertyName !== 'transform') return
      finishTransition()
    }
    el.addEventListener('transitionend', onEnd)
    return () => el.removeEventListener('transitionend', onEnd)
  }, [phase, mapSlideIn, finishTransition])

  const loadingClass =
    phase === 'transition' ? styles.loadingExit : styles.loadingEnter
  const mapClass =
    phase === 'ready' || phase === 'join' || phase === 'sessionLoading' || mapSlideIn
      ? styles.mapEnterEnd
      : styles.mapEnterStart

  return (
    <div className={styles.shell}>
      <div className={styles.viewport}>
        {showMap && bootstrap && gameMode && mapPlayState && (
          <div
            ref={mapLayerRef}
            className={`${styles.layer} ${styles.mapLayer} ${mapClass}`}
          >
            <GameMapView
              key={runEpoch}
              bootstrap={bootstrap}
              playState={mapPlayState}
              gameMode={gameMode}
              session={session}
              runEpoch={runEpoch}
              playable={playable}
              onRequestReplay={() => void replay()}
              onRequestRejoin={restartJoin}
            />
            {showJoinOverlay && (
              <HeroJoinOverlay
                loading={phase === 'sessionLoading'}
                error={joinError}
                onSubmit={(name) => void startSession(name)}
              />
            )}
          </div>
        )}
        {showModeSelect && (
          <div className={`${styles.layer} ${styles.loadingLayer} ${styles.loadingEnter}`}>
            <ModeSelectScreen
              onSelect={handleSelectMode}
              disabled={modeSelectBusy}
              wsError={wsError}
            />
          </div>
        )}
        {showLoading && (
          <div className={`${styles.layer} ${styles.loadingLayer} ${loadingClass}`}>
            <LoadingPage
              message={
                phase === 'error' && error
                  ? 'Waiting for server…'
                  : undefined
              }
            />
          </div>
        )}
      </div>
      {phase === 'error' && error && (
        <div className={styles.errorBanner} role="alert">
          <span>{error}</span>
          <button type="button" className={styles.retryButton} onClick={retry}>
            Retry
          </button>
        </div>
      )}
    </div>
  )
}