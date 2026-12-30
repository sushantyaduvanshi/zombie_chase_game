from __future__ import annotations

import copy
import threading
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Literal

from app.domain.npcs import HeroNpc
from app.domain.npcs.appearance import NpcAppearance
from app.domain.position import GridPosition
from app.schemas.game import (
    GridPosition as GridPositionDto,
    NpcInstanceDto,
    NpcsDto,
    ZombieNpcDto,
)
from app.schemas.session import HeroPatchResponse, HeroSessionResponse
from app.services.dto_mappers import appearance_to_dto, hero_to_dto, npc_instance_to_dto
from app.services.map_registry import map_registry
from app.services.world_seed import WorldTemplate


class HeroNameConflictError(Exception):
    pass


class HeroNotFoundError(Exception):
    pass


class HeroNotActiveError(Exception):
    pass


class HeroNotAtFinishError(Exception):
    pass


class HeroCannotDefeatError(Exception):
    pass


class ZombieNotFoundError(Exception):
    pass


class StaleZombieUpdateError(Exception):
    pass


HeroStatus = Literal["active", "finished", "abandoned"]
RoomStatus = Literal["active", "idle"]
ZombieMovementMode = Literal["random", "chase_hero"]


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
    downed: bool = False


@dataclass
class ZombieRuntime:
    zombie_id: str
    position: GridPosition
    walk_speed: float
    movement_mode: ZombieMovementMode
    seq: int = 0


@dataclass
class ZombieStepResult:
    zombie_id: str
    from_position: GridPosition
    to_position: GridPosition
    walk_speed: float
    movement_mode: ZombieMovementMode
    seq: int


@dataclass
class RoomState:
    map_id: str
    status: RoomStatus = "idle"
    active_hero_ids: set[str] = field(default_factory=set)
    npc_snapshot: list[NpcInstanceDto] = field(default_factory=list)
    last_snapshot_at: datetime | None = None
    zombie_runtime: dict[str, ZombieRuntime] = field(default_factory=dict)


def _normalize_hero_name(raw: str) -> str:
    name = raw.strip()
    if not name:
        raise ValueError("heroName must not be empty")
    return name


def _snapshot_from_templates(world: WorldTemplate) -> list[NpcInstanceDto]:
    return [npc_instance_to_dto(npc) for npc in world.npc_templates]


def _clone_snapshot(npcs: list[NpcInstanceDto]) -> list[NpcInstanceDto]:
    return [copy.deepcopy(n) for n in npcs]


def _ensure_zombie_runtime(room: RoomState) -> None:
    for npc in room.npc_snapshot:
        if not isinstance(npc, ZombieNpcDto):
            continue
        if npc.id in room.zombie_runtime:
            continue
        room.zombie_runtime[npc.id] = ZombieRuntime(
            zombie_id=npc.id,
            position=GridPosition(npc.position.row, npc.position.col),
            walk_speed=npc.walk_speed,
            movement_mode=npc.movement_mode,
            seq=0,
        )


def _set_zombie_position_in_snapshot(
    room: RoomState, zombie_id: str, position: GridPosition
) -> None:
    for i, npc in enumerate(room.npc_snapshot):
        if isinstance(npc, ZombieNpcDto) and npc.id == zombie_id:
            room.npc_snapshot[i] = npc.model_copy(
                update={
                    "position": GridPositionDto(
                        row=position.row, col=position.col
                    )
                }
            )
            return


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
                _ensure_zombie_runtime(room)
            else:
                _ensure_zombie_runtime(room)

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

            return self._hero_patch_response_unlocked(record)

    def declare_hero_victory(self, hero_id: str) -> HeroPatchResponse:
        with self._lock:
            record = self._heroes.get(hero_id)
            if record is None:
                raise HeroNotFoundError()

            if record.status == "finished":
                return self._hero_patch_response_unlocked(record)

            if record.status != "active":
                raise HeroNotActiveError()

            world = map_registry.get_world(record.map_id)
            finish = world.map.finish
            if (
                record.position.row != finish.row
                or record.position.col != finish.col
            ):
                raise HeroNotAtFinishError()

            record.status = "finished"
            room = self._rooms.get(record.map_id)
            if room is not None:
                room.active_hero_ids.discard(hero_id)
                if not room.active_hero_ids:
                    room.status = "idle"

            return self._hero_patch_response_unlocked(record)

    def apply_hero_downed(
        self,
        hero_id: str,
        *,
        lives: int,
        position: GridPositionDto,
    ) -> HeroPatchResponse:
        with self._lock:
            record = self._heroes.get(hero_id)
            if record is None:
                raise HeroNotFoundError()
            if record.status != "active":
                raise HeroNotActiveError()
            record.lives = lives
            record.position = GridPosition(position.row, position.col)
            record.downed = True
            return self._hero_patch_response_unlocked(record)

    def apply_hero_respawn(
        self,
        hero_id: str,
        *,
        lives: int,
        position: GridPositionDto,
    ) -> HeroPatchResponse:
        with self._lock:
            record = self._heroes.get(hero_id)
            if record is None:
                raise HeroNotFoundError()
            if record.status != "active":
                raise HeroNotActiveError()
            record.lives = lives
            record.position = GridPosition(position.row, position.col)
            record.downed = False
            return self._hero_patch_response_unlocked(record)

    def declare_hero_defeat(self, hero_id: str) -> HeroPatchResponse:
        with self._lock:
            record = self._heroes.get(hero_id)
            if record is None:
                raise HeroNotFoundError()
            if record.status != "active":
                raise HeroNotActiveError()
            if record.lives > 0:
                raise HeroCannotDefeatError()
            record.status = "abandoned"
            record.downed = True
            room = self._rooms.get(record.map_id)
            if room is not None:
                room.active_hero_ids.discard(hero_id)
                if not room.active_hero_ids:
                    room.status = "idle"
            return self._hero_patch_response_unlocked(record)

    def _hero_patch_response_unlocked(self, record: HeroRecord) -> HeroPatchResponse:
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
                if record.downed or record.lives <= 0:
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

    def list_active_hero_targets(self, map_id: str) -> list[tuple[str, GridPosition]]:
        with self._lock:
            room = self._rooms.get(map_id)
            if room is None:
                return []
            out: list[tuple[str, GridPosition]] = []
            for hero_id in room.active_hero_ids:
                record = self._heroes.get(hero_id)
                if record is None or record.status != "active":
                    continue
                if record.downed or record.lives <= 0:
                    continue
                out.append((hero_id, GridPosition(record.position.row, record.position.col)))
            return out

    def get_zombie_presence(self, map_id: str) -> list[dict[str, object]]:
        with self._lock:
            room = self._rooms.get(map_id)
            if room is None:
                return []
            _ensure_zombie_runtime(room)
            payload: list[dict[str, object]] = []
            for z in room.zombie_runtime.values():
                payload.append(
                    {
                        "zombie_id": z.zombie_id,
                        "position": {"row": z.position.row, "col": z.position.col},
                        "walk_speed": z.walk_speed,
                        "movement_mode": z.movement_mode,
                        "seq": z.seq,
                    }
                )
            return payload

    def get_zombie_runtime(self, map_id: str, zombie_id: str) -> ZombieRuntime | None:
        with self._lock:
            room = self._rooms.get(map_id)
            if room is None:
                return None
            return room.zombie_runtime.get(zombie_id)

    def list_zombie_runtimes(self, map_id: str) -> list[ZombieRuntime]:
        with self._lock:
            room = self._rooms.get(map_id)
            if room is None:
                return []
            if room.npc_snapshot:
                _ensure_zombie_runtime(room)
            return list(room.zombie_runtime.values())

    def apply_zombie_step(
        self,
        map_id: str,
        zombie_id: str,
        to_position: GridPosition,
    ) -> ZombieStepResult:
        with self._lock:
            room = self._rooms.get(map_id)
            if room is None:
                raise ZombieNotFoundError()
            runtime = room.zombie_runtime.get(zombie_id)
            if runtime is None:
                raise ZombieNotFoundError()
            from_pos = GridPosition(runtime.position.row, runtime.position.col)
            runtime.position = GridPosition(to_position.row, to_position.col)
            runtime.seq += 1
            _set_zombie_position_in_snapshot(room, zombie_id, runtime.position)
            return ZombieStepResult(
                zombie_id=zombie_id,
                from_position=from_pos,
                to_position=runtime.position,
                walk_speed=runtime.walk_speed,
                movement_mode=runtime.movement_mode,
                seq=runtime.seq,
            )

    def apply_webhook_zombie_update(
        self,
        map_id: str,
        zombie_id: str,
        *,
        seq: int,
        position: GridPositionDto | None = None,
        movement_mode: ZombieMovementMode | None = None,
        walk_speed: float | None = None,
    ) -> bool:
        with self._lock:
            room = self._rooms.get(map_id)
            if room is None:
                return False
            _ensure_zombie_runtime(room)
            runtime = room.zombie_runtime.get(zombie_id)
            if runtime is None:
                return False
            if seq <= runtime.seq:
                return False
            if position is not None:
                runtime.position = GridPosition(position.row, position.col)
                _set_zombie_position_in_snapshot(room, zombie_id, runtime.position)
            if movement_mode is not None:
                runtime.movement_mode = movement_mode
            if walk_speed is not None and walk_speed > 0:
                runtime.walk_speed = walk_speed
            runtime.seq = seq
            return True

    def _ensure_room(self, map_id: str) -> RoomState:
        room = self._rooms.get(map_id)
        if room is None:
            room = RoomState(map_id=map_id)
            self._rooms[map_id] = room
        return room


game_memory_store = GameMemoryStore()