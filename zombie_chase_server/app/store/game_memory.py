from __future__ import annotations

import copy
import threading
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Literal

from app.domain.npcs import HeroNpc
from app.domain.npcs.appearance import NpcAppearance
from app.domain.position import GridPosition
from app.schemas.game import GridPosition as GridPositionDto, NpcInstanceDto, NpcsDto
from app.schemas.session import HeroPatchResponse, HeroSessionResponse
from app.services.dto_mappers import appearance_to_dto, hero_to_dto, npc_instance_to_dto
from app.services.world_seed import WorldTemplate


class HeroNameConflictError(Exception):
    pass


class HeroNotFoundError(Exception):
    pass


HeroStatus = Literal["active", "finished", "abandoned"]
RoomStatus = Literal["active", "idle"]


@dataclass
class HeroRecord:
    hero_id: str
    hero_name: str
    map_id: str
    status: HeroStatus
    lives: int
    max_lives: int
    walk_speed: float
    position: GridPosition
    appearance: NpcAppearance


@dataclass
class RoomState:
    map_id: str
    status: RoomStatus = "idle"
    active_hero_ids: set[str] = field(default_factory=set)
    npc_snapshot: list[NpcInstanceDto] = field(default_factory=list)
    last_snapshot_at: datetime | None = None


def _normalize_hero_name(raw: str) -> str:
    name = raw.strip()
    if not name:
        raise ValueError("heroName must not be empty")
    return name


def _snapshot_from_templates(world: WorldTemplate) -> list[NpcInstanceDto]:
    return [npc_instance_to_dto(npc) for npc in world.npc_templates]


def _clone_snapshot(npcs: list[NpcInstanceDto]) -> list[NpcInstanceDto]:
    return [copy.deepcopy(n) for n in npcs]


class GameMemoryStore:
    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._heroes: dict[str, HeroRecord] = {}
        self._rooms: dict[str, RoomState] = {}

    def reset(self) -> None:
        with self._lock:
            self._heroes.clear()
            self._rooms.clear()

    def get_room(self, map_id: str) -> RoomState | None:
        with self._lock:
            room = self._rooms.get(map_id)
            if room is None:
                return None
            return RoomState(
                map_id=room.map_id,
                status=room.status,
                active_hero_ids=set(room.active_hero_ids),
                npc_snapshot=_clone_snapshot(room.npc_snapshot),
                last_snapshot_at=room.last_snapshot_at,
            )

    def create_hero_session(
        self,
        hero_name: str,
        world: WorldTemplate,
    ) -> HeroSessionResponse:
        normalized = _normalize_hero_name(hero_name)
        hero_id = normalized
        map_id = world.map.id

        with self._lock:
            existing = self._heroes.get(hero_id)
            if existing is not None and existing.status == "active":
                raise HeroNameConflictError()

            room = self._ensure_room(map_id)

            if not room.npc_snapshot:
                room.npc_snapshot = _snapshot_from_templates(world)
                room.last_snapshot_at = datetime.now(timezone.utc)

            template = world.hero_template
            hero_domain = HeroNpc(
                id=hero_id,
                walk_speed=template.walk_speed,
                max_lives=template.max_lives,
                lives=template.max_lives,
                position=GridPosition(template.position.row, template.position.col),
                appearance=copy.deepcopy(template.appearance),
            )

            record = HeroRecord(
                hero_id=hero_id,
                hero_name=normalized,
                map_id=map_id,
                status="active",
                lives=hero_domain.lives,
                max_lives=hero_domain.max_lives,
                walk_speed=hero_domain.walk_speed,
                position=hero_domain.position,
                appearance=hero_domain.appearance,
            )
            self._heroes[hero_id] = record

            room.active_hero_ids.add(hero_id)
            room.status = "active"

            hero_dto = hero_to_dto(hero_domain)
            npcs_dto = NpcsDto(
                hero=hero_dto,
                npcs=_clone_snapshot(room.npc_snapshot),
            )

            return HeroSessionResponse(
                hero_id=hero_id,
                hero_name=normalized,
                map_id=map_id,
                room_id=map_id,
                status="active",
                lives=record.lives,
                max_lives=record.max_lives,
                walk_speed=record.walk_speed,
                position=GridPositionDto(
                    row=record.position.row, col=record.position.col
                ),
                appearance=appearance_to_dto(hero_domain.appearance),
                npcs=npcs_dto,
            )

    def patch_hero(
        self,
        hero_id: str,
        *,
        lives: int | None = None,
        position: GridPositionDto | None = None,
        status: HeroStatus | None = None,
    ) -> HeroPatchResponse:
        with self._lock:
            record = self._heroes.get(hero_id)
            if record is None:
                raise HeroNotFoundError()

            if lives is not None:
                record.lives = lives
            if position is not None:
                record.position = GridPosition(position.row, position.col)
            if status is not None:
                record.status = status
                if status != "active":
                    room = self._rooms.get(record.map_id)
                    if room is not None:
                        room.active_hero_ids.discard(hero_id)
                        if not room.active_hero_ids:
                            room.status = "idle"

            hero_domain = HeroNpc(
                id=record.hero_id,
                walk_speed=record.walk_speed,
                max_lives=record.max_lives,
                lives=record.lives,
                position=record.position,
                appearance=record.appearance,
            )

            return HeroPatchResponse(
                hero_id=record.hero_id,
                hero_name=record.hero_name,
                map_id=record.map_id,
                room_id=record.map_id,
                status=record.status,
                lives=record.lives,
                max_lives=record.max_lives,
                walk_speed=record.walk_speed,
                position=GridPositionDto(
                    row=record.position.row, col=record.position.col
                ),
                appearance=appearance_to_dto(hero_domain.appearance),
            )

    def get_active_session(self, hero_id: str, map_id: str) -> HeroRecord | None:
        with self._lock:
            record = self._heroes.get(hero_id)
            if record is None or record.status != "active":
                return None
            if record.map_id != map_id:
                return None
            return record

    def list_active_heroes_on_map(
        self, map_id: str, *, exclude_hero_id: str | None = None
    ) -> list[dict[str, object]]:
        with self._lock:
            room = self._rooms.get(map_id)
            if room is None:
                return []
            heroes: list[dict[str, object]] = []
            for hero_id in room.active_hero_ids:
                if exclude_hero_id is not None and hero_id == exclude_hero_id:
                    continue
                record = self._heroes.get(hero_id)
                if record is None or record.status != "active":
                    continue
                heroes.append(
                    {
                        "hero_id": record.hero_id,
                        "position": {
                            "row": record.position.row,
                            "col": record.position.col,
                        },
                    }
                )
            return heroes

    def _ensure_room(self, map_id: str) -> RoomState:
        room = self._rooms.get(map_id)
        if room is None:
            room = RoomState(map_id=map_id)
            self._rooms[map_id] = room
        return room


game_memory_store = GameMemoryStore()