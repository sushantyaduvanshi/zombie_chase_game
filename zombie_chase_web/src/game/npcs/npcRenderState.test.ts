import { describe, expect, it } from 'vitest'
import {
  resolveHeroRenderState,
  resolveRemoteHeroRenderState,
  resolveZombieRenderState,
} from './npcRenderState'

describe('npcRenderState', () => {
  it('hero hurt takes precedence over movement', () => {
    expect(
      resolveHeroRenderState({
        phase: 'playing',
        isMoving: true,
        hurtUntil: 9_999,
        attackUntil: 0,
        now: 100,
      }),
    ).toBe('hurt')
  })

  it('hero dead when dying after hurt', () => {
    expect(
      resolveHeroRenderState({
        phase: 'dying',
        isMoving: false,
        hurtUntil: 0,
        attackUntil: 0,
        now: 100,
      }),
    ).toBe('dead')
  })

  it('remote downed uses dead state', () => {
    expect(
      resolveRemoteHeroRenderState({ phase: 'downed', isMoving: false }),
    ).toBe('dead')
  })

  it('zombie overlay overrides shuffle', () => {
    expect(
      resolveZombieRenderState({ isMoving: true, cosmeticOverlay: 'attacking' }),
    ).toBe('attacking')
  })
})