from app.domain.npcs import HeroNpc, ZombieNpc
from app.domain.npcs.appearance import NpcAppearance
from app.schemas.game import (
    GridPosition as GridPositionDto,
    HeroNpcDto,
    HeroSpawnTemplateDto,
    NpcAppearanceDto,
    NpcInstanceDto,
    ZombieNpcDto,
)

NpcInstance = HeroNpc | ZombieNpc


def appearance_to_dto(appearance: NpcAppearance) -> NpcAppearanceDto:
    return NpcAppearanceDto(
        visual_id=appearance.visual_id,
        idle_url=appearance.idle_url,
        run_url=appearance.run_url,
        scale_ratio=appearance.scale_ratio,
    )


def hero_template_to_dto(hero: HeroNpc) -> HeroSpawnTemplateDto:
    return HeroSpawnTemplateDto(
        walk_speed=hero.walk_speed,
        max_lives=hero.max_lives,
        position=GridPositionDto(row=hero.position.row, col=hero.position.col),
        appearance=appearance_to_dto(hero.appearance),
    )


def hero_to_dto(hero: HeroNpc) -> HeroNpcDto:
    return HeroNpcDto(
        id=hero.id,
        walk_speed=hero.walk_speed,
        max_lives=hero.max_lives,
        lives=hero.lives,
        position=GridPositionDto(row=hero.position.row, col=hero.position.col),
        appearance=appearance_to_dto(hero.appearance),
    )


def npc_instance_to_dto(npc: NpcInstance) -> NpcInstanceDto:
    if isinstance(npc, ZombieNpc):
        return ZombieNpcDto(
            id=npc.id,
            walk_speed=npc.walk_speed,
            position=GridPositionDto(row=npc.position.row, col=npc.position.col),
            movement_mode=npc.movement_mode,
            appearance=appearance_to_dto(npc.appearance),
        )
    return hero_to_dto(npc)