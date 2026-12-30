/** Keys that move the hero on the grid (must match useHeroGridMovement). */
export const HERO_NAVIGATION_KEY_CODES = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'w',
  'W',
  's',
  'S',
  'a',
  'A',
  'd',
  'D',
])

const NON_ATTACK_MODIFIER_KEYS = new Set([
  'Tab',
  'Escape',
  'Shift',
  'Control',
  'Meta',
  'Alt',
  'CapsLock',
  'Dead',
])

export function isHeroNavigationKey(key: string): boolean {
  return HERO_NAVIGATION_KEY_CODES.has(key)
}

/** Attack cosmetic: any “action” key that is not movement or a modifier. */
export function isHeroAttackTriggerKey(key: string): boolean {
  if (isHeroNavigationKey(key)) return false
  if (NON_ATTACK_MODIFIER_KEYS.has(key)) return false
  if (/^F\d{1,2}$/.test(key)) return false
  if (key === ' ') return true
  if (key.length === 1) return true
  return false
}