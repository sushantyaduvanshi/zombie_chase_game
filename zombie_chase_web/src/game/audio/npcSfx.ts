export type NpcSfxKind = 'heroAttack' | 'heroHurt' | 'zombieShuffle'

export function playNpcSfx(_kind: NpcSfxKind, _options?: { enabled?: boolean }): void {
  if (import.meta.env.VITE_NPC_SFX !== '1') return
  // Asset URLs can be wired when sound files are added to the repo.
}