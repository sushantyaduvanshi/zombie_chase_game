import type { GamePlayMode } from '../../gameplay/types'
import styles from './ModeSelectScreen.module.css'

export type ModeSelectScreenProps = {
  onSelect: (mode: GamePlayMode) => void
  disabled?: boolean
  wsError?: string | null
}

export function ModeSelectScreen({ onSelect, disabled, wsError }: ModeSelectScreenProps) {
  return (
    <div className={styles.page}>
      <div className={styles.vignette} aria-hidden="true" />
      <header className={styles.header}>
        <h1 className={styles.title}>Zombie Chase</h1>
        <p className={styles.tagline}>Choose how you want to play</p>
      </header>
      <div className={styles.actions} role="group" aria-label="Game mode">
        <button
          type="button"
          className={styles.modeButton}
          disabled={disabled}
          onClick={() => onSelect('solo')}
        >
          <span className={styles.modeTitle}>Solo</span>
          <span className={styles.modeDetail}>
            Local play on this device. Map and NPCs load from bootstrap only—no WebSocket.
          </span>
        </button>
        <button
          type="button"
          className={`${styles.modeButton} ${styles.modeButtonMulti}`}
          disabled={disabled}
          onClick={() => onSelect('multiplayer')}
        >
          <span className={styles.modeTitle}>Multiplayer</span>
          <span className={styles.modeDetail}>
            Shared map with other heroes. Enter your name and sync position over WebSocket.
          </span>
        </button>
      </div>
      {wsError && (
        <p className={styles.wsError} role="alert">
          {wsError}
        </p>
      )}
    </div>
  )
}