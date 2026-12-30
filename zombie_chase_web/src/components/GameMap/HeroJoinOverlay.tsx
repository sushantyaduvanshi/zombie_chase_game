import { useCallback, useState, type FormEvent } from 'react'
import styles from './HeroJoinOverlay.module.css'

export type HeroJoinOverlayProps = {
  loading?: boolean
  error?: string | null
  onSubmit: (heroName: string) => void
}

export function HeroJoinOverlay({ loading = false, error, onSubmit }: HeroJoinOverlayProps) {
  const [name, setName] = useState('')

  const handleSubmit = useCallback(
    (e: FormEvent) => {
      e.preventDefault()
      const trimmed = name.trim()
      if (!trimmed || loading) return
      onSubmit(trimmed)
    },
    [name, loading, onSubmit],
  )

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="join-title">
      <form className={styles.panel} onSubmit={handleSubmit}>
        <h2 id="join-title" className={styles.title}>
          Enter hero name
        </h2>
        <p className={styles.hint}>Your name must be unique among active players on this map.</p>
        <input
          className={styles.input}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Hero name"
          autoComplete="off"
          maxLength={32}
          disabled={loading}
        />
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <button className={styles.button} type="submit" disabled={loading || !name.trim()}>
          {loading ? 'Starting…' : 'Start game'}
        </button>
      </form>
    </div>
  )
}