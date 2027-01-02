/** Arrow key strings used by the on-screen D-pad (must exist in useHeroGridMovement KEY_TO_DIR). */
export const TOUCH_PAD_DIRECTION_KEYS = {
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
} as const

export type TouchPadDirection = keyof typeof TOUCH_PAD_DIRECTION_KEYS