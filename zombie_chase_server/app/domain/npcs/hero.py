from dataclasses import dataclass
from typing import Literal

from app.domain.position import GridPosition

from .appearance import NpcAppearance, default_appearance_for_kind
from .npc import Npc

DEFAULT_HERO_WALK_SPEED = 1.0
DEFAULT_HERO_MAX_LIVES = 3


@dataclass
class HeroNpc(Npc):
    id: str = "hero_player"
    walk_speed: float = DEFAULT_HERO_WALK_SPEED
    max_lives: int = DEFAULT_HERO_MAX_LIVES
    lives: int = DEFAULT_HERO_MAX_LIVES
    position: GridPosition = GridPosition(0, 0)
    appearance: NpcAppearance = default_appearance_for_kind("hero")

    @property
    def kind(self) -> Literal["hero"]:
        return "hero"