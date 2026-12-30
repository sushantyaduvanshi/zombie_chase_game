import type { GameBootstrapDto, GamePlayDto, HeroSessionResponse } from './types'

export function mergePlayState(
  bootstrap: GameBootstrapDto,
  session: HeroSessionResponse,
): GamePlayDto {
  return {
    map: bootstrap.map,
    npcs: session.npcs,
  }
}