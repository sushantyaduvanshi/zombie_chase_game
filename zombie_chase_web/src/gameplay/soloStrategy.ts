import { bootstrapPreviewPlayState } from '../api/bootstrapPreview'
import type { GameBootstrapDto } from '../api/types'
import type { GameplayContext, GameplayReplayResult, GameplayStrategy } from './types'

export const soloStrategy: GameplayStrategy = {
  mode: 'solo',

  initialPlayState(bootstrap: GameBootstrapDto) {
    return bootstrapPreviewPlayState(bootstrap)
  },

  async replay(ctx: GameplayContext): Promise<GameplayReplayResult> {
    if (!ctx.bootstrap) {
      return { ok: false, joinError: 'Could not restart.', needsJoin: false }
    }
    return {
      ok: true,
      playState: bootstrapPreviewPlayState(ctx.bootstrap),
      session: null,
      bumpEpoch: true,
    }
  },

  syncHeroState() {
    /* solo: local-only simulation */
  },
}