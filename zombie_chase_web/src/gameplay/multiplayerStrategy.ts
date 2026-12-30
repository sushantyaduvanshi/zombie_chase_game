import { HeroSessionError, fetchHeroSession } from '../api/fetchHeroSession'
import { mergePlayState } from '../api/mergePlayState'
import { patchHero } from '../api/patchHero'
import { bootstrapPreviewPlayState } from '../api/bootstrapPreview'
import type { GameBootstrapDto } from '../api/types'
import type { GameplayContext, GameplayReplayResult, GameplayStrategy } from './types'

export const multiplayerStrategy: GameplayStrategy = {
  mode: 'multiplayer',

  initialPlayState(bootstrap: GameBootstrapDto) {
    return bootstrapPreviewPlayState(bootstrap)
  },

  async replay(ctx: GameplayContext): Promise<GameplayReplayResult> {
    const heroName = ctx.session?.hero_name
    if (!ctx.bootstrap || !heroName) {
      return {
        ok: false,
        joinError: 'Enter your hero name to play again.',
        needsJoin: true,
      }
    }

    if (ctx.session?.hero_id) {
      try {
        await patchHero(ctx.session.hero_id, { status: 'finished' })
      } catch {
        /* allow new session if already finished */
      }
    }

    try {
      const created = await fetchHeroSession(heroName, ctx.bootstrap.map.id)
      return {
        ok: true,
        playState: mergePlayState(ctx.bootstrap, created),
        session: created,
        bumpEpoch: true,
      }
    } catch (e) {
      if (e instanceof HeroSessionError && e.status === 409) {
        return {
          ok: false,
          joinError: 'That name is still in an active match. Enter your name again.',
          needsJoin: true,
        }
      }
      const message = e instanceof Error ? e.message : 'Could not restart session'
      return {
        ok: false,
        joinError: `${message}. Please enter your hero name again.`,
        needsJoin: true,
      }
    }
  },

  syncHeroState(_ctx: GameplayContext, heroId: string | undefined, patch) {
    if (!heroId) return
    void patchHero(heroId, patch).catch(() => {})
  },
}