import { useCallback, type MutableRefObject, type PointerEvent } from 'react'
import {
  TOUCH_PAD_DIRECTION_KEYS,
  type TouchPadDirection,
} from '../../game/input/heroTouchPadKeys'
import { useTouchPadSide } from '../../hooks/useTouchPadSide'
import styles from './TouchGamepad.module.css'

export type TouchGamepadProps = {
  externalKeysRef: MutableRefObject<Set<string>>
  onHeldChange: () => void
}

const DIRECTION_GLYPH: Record<TouchPadDirection, string> = {
  up: '▲',
  down: '▼',
  left: '◀',
  right: '▶',
}

const DIRECTION_LABEL: Record<TouchPadDirection, string> = {
  up: 'Move up',
  down: 'Move down',
  left: 'Move left',
  right: 'Move right',
}

const CLASS_FOR_DIR: Record<TouchPadDirection, string> = {
  up: styles.padUp,
  down: styles.padDown,
  left: styles.padLeft,
  right: styles.padRight,
}

type PadButtonProps = {
  direction: TouchPadDirection
  onPress: (direction: TouchPadDirection, event: PointerEvent<HTMLButtonElement>) => void
  onRelease: (event: PointerEvent<HTMLButtonElement>) => void
}

function PadButton({ direction, onPress, onRelease }: PadButtonProps) {
  return (
    <button
      type="button"
      className={`${styles.padButton} ${CLASS_FOR_DIR[direction]}`}
      aria-label={DIRECTION_LABEL[direction]}
      onPointerDown={(e) => onPress(direction, e)}
      onPointerUp={onRelease}
      onPointerCancel={onRelease}
    >
      <span aria-hidden>{DIRECTION_GLYPH[direction]}</span>
    </button>
  )
}

export function TouchGamepad({ externalKeysRef, onHeldChange }: TouchGamepadProps) {
  const [side, toggleSide] = useTouchPadSide()

  const releaseAll = useCallback(() => {
    externalKeysRef.current.clear()
    onHeldChange()
  }, [externalKeysRef, onHeldChange])

  const press = useCallback(
    (direction: TouchPadDirection, event: PointerEvent<HTMLButtonElement>) => {
      event.preventDefault()
      event.currentTarget.setPointerCapture(event.pointerId)
      externalKeysRef.current.clear()
      externalKeysRef.current.add(TOUCH_PAD_DIRECTION_KEYS[direction])
      onHeldChange()
    },
    [externalKeysRef, onHeldChange],
  )

  const release = useCallback(
    (event: PointerEvent<HTMLButtonElement>) => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
      releaseAll()
    },
    [releaseAll],
  )

  const stackClass =
    side === 'left'
      ? `${styles.padStack} ${styles.padStackLeft}`
      : `${styles.padStack} ${styles.padStackRight}`

  const settingsLabel =
    side === 'right' ? 'Switch movement controls to left side' : 'Switch movement controls to right side'

  return (
    <div className={stackClass}>
      <button
        type="button"
        className={styles.settingsButton}
        aria-label={settingsLabel}
        onClick={toggleSide}
      >
        <span aria-hidden>⚙</span>
      </button>
      <div className={styles.padGrid}>
        <PadButton direction="up" onPress={press} onRelease={release} />
        <PadButton direction="left" onPress={press} onRelease={release} />
        <div className={styles.padSpacer} aria-hidden />
        <PadButton direction="right" onPress={press} onRelease={release} />
        <PadButton direction="down" onPress={press} onRelease={release} />
      </div>
    </div>
  )
}