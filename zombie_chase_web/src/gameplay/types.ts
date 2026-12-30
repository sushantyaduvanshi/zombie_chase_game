import type { GameBootstrapDto, GamePlayDto, GridPosition, HeroSessionResponse } from '../api/types'

export type GamePlayMode = 'solo' | 'multiplayer'

export type HeroSyncPatch = {
  lives?: number
  position?: GridPosition
  status?: 'finished'
}

export type GameplayContext = {
  bootstrap: GameBootstrapDto
  session: HeroSessionResponse | null
  playState: GamePlayDto | null
}

export type GameplayReplayResult =
  | { ok: true; playState: GamePlayDto; session: HeroSessionResponse | null; bumpEpoch: boolean }
  | { ok: false; joinError: string; needsJoin: boolean }

export interface GameplayStrategy {
  readonly mode: GamePlayMode
  initialPlayState(bootstrap: GameBootstrapDto): GamePlayDto
  replay(ctx: GameplayContext): Promise<GameplayReplayResult>
  syncHeroState(ctx: GameplayContext, heroId: string | undefined, patch: HeroSyncPatch): void
}