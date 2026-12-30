from dataclasses import dataclass
from typing import Literal

from app.domain.position import GridPosition

from .appearance import NpcAppearance, default_appearance_for_kind
from .npc import Npc

DEFAULT_ZOMBIE_WALK_SPEED = 0.5
ZombieMovementMode = Literal["random", "chase_hero"]
DEFAULT_ZOMBIE_MOVEMENT_MODE: ZombieMovementMode = "random"


@dataclass
class ZombieNpc(Npc):
    id: str = "zombie"
    walk_speed: float = DEFAULT_ZOMBIE_WALK_SPEED
    position: GridPosition = GridPosition(0, 0)
    movement_mode: ZombieMovementMode = DEFAULT_ZOMBIE_MOVEMENT_MODE
    appearance: NpcAppearance = default_appearance_for_kind("zombie")

    @property
    def kind(self) -> Literal["zombie"]:
        return "zombie"