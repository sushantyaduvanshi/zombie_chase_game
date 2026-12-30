import type { GameBootstrapDto, GamePlayDto } from './types'

/** Static map preview while hero join overlay is shown (before session). */
export function bootstrapPreviewPlayState(bootstrap: GameBootstrapDto): GamePlayDto {
  const t = bootstrap.spawn_templates
  return {
    map: bootstrap.map,
    npcs: {
      hero: {
        id: 'preview',
        kind: 'hero',
        walk_speed: t.hero.walk_speed,
        max_lives: t.hero.max_lives,
        lives: t.hero.max_lives,
        position: t.hero.position,
        appearance: t.hero.appearance,
      },
      npcs: t.npcs,
    },
  }
}