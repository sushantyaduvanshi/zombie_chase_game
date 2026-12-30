from abc import ABC, abstractmethod
from typing import Literal

from app.domain.position import GridPosition

NpcKind = Literal["hero", "zombie"]


class Npc(ABC):
    @property
    @abstractmethod
    def kind(self) -> NpcKind: ...

    walk_speed: float
    position: GridPosition