from typing import Annotated, Literal, Union

from pydantic import BaseModel, Field

from app.domain.npcs.appearance import (
    DEFAULT_NPC_SCALE_RATIO,
    NPC_SCALE_RATIO_MAX,
    NPC_SCALE_RATIO_MIN,
)


class GridPosition(BaseModel):
    row: int = Field(ge=0)
    col: int = Field(ge=0)


class MapRenderingDto(BaseModel):
    npc_scale_ratio: float = Field(
        default=DEFAULT_NPC_SCALE_RATIO,
        ge=NPC_SCALE_RATIO_MIN,
        le=NPC_SCALE_RATIO_MAX,
    )


class NpcAppearanceDto(BaseModel):
    visual_id: str
    idle_url: str | None = None
    run_url: str | None = None
    scale_ratio: float | None = Field(default=None, ge=NPC_SCALE_RATIO_MIN, le=NPC_SCALE_RATIO_MAX)


class MapDto(BaseModel):
    id: str
    name: str
    image_url: str
    width: int = Field(ge=1)
    height: int = Field(ge=1)
    grid: list[list[int]]
    finish: GridPosition
    rendering: MapRenderingDto = Field(default_factory=MapRenderingDto)


class HeroNpcDto(BaseModel):
    id: str = Field(min_length=1)
    kind: Literal["hero"] = "hero"
    walk_speed: float = Field(gt=0)
    max_lives: int = Field(ge=1)
    lives: int = Field(ge=0)
    position: GridPosition
    appearance: NpcAppearanceDto


class ZombieNpcDto(BaseModel):
    id: str = Field(min_length=1)
    kind: Literal["zombie"] = "zombie"
    walk_speed: float = Field(gt=0)
    position: GridPosition
    movement_mode: Literal["random", "chase_hero"] = "random"
    appearance: NpcAppearanceDto


NpcInstanceDto = Annotated[
    Union[HeroNpcDto, ZombieNpcDto],
    Field(discriminator="kind"),
]


class NpcsDto(BaseModel):
    hero: HeroNpcDto
    npcs: list[NpcInstanceDto] = Field(default_factory=list)


class HeroSpawnTemplateDto(BaseModel):
    walk_speed: float = Field(gt=0)
    max_lives: int = Field(ge=1)
    position: GridPosition
    appearance: NpcAppearanceDto


class SpawnTemplatesDto(BaseModel):
    hero: HeroSpawnTemplateDto
    npcs: list[NpcInstanceDto] = Field(default_factory=list)


class GameBootstrapDto(BaseModel):
    map: MapDto
    spawn_templates: SpawnTemplatesDto