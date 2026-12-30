from __future__ import annotations

import asyncio
import time
from dataclasses import dataclass, field

from app.game.grid_movement import PersistentRandomWalker
from app.game.zombie_strategies import (
    HeroTarget,
    ZombieMovementContext,
    facing_from_step,
    pick_next_zombie_cell,
    step_duration_ms,
)
from app.services.map_registry import map_registry
from app.store.game_memory import ZombieNotFoundError, game_memory_store
from app.ws.map_channel_hub import map_channel_hub


@dataclass
class _ZombieTaskState:
    task: asyncio.Task[None] | None = None
    in_flight: bool = False
    random_walker: PersistentRandomWalker = field(default_factory=PersistentRandomWalker)


class ZombieRoomEngine:
    def __init__(self) -> None:
        self._lock = asyncio.Lock()
        self._rooms: dict[str, dict[str, _ZombieTaskState]] = {}
        self._sleep = asyncio.sleep

    def reset(self) -> None:
        for map_id in list(self._rooms.keys()):
            self._cancel_room_unlocked(map_id)
        self._rooms.clear()

    async def shutdown_all(self) -> None:
        async with self._lock:
            for map_id in list(self._rooms.keys()):
                self._cancel_room_unlocked(map_id)
            self._rooms.clear()

    async def ensure_running(self, map_id: str) -> None:
        async with self._lock:
            if map_id in self._rooms:
                return
            zombies = game_memory_store.list_zombie_runtimes(map_id)
            if not zombies:
                return
            self._rooms[map_id] = {z.zombie_id: _ZombieTaskState() for z in zombies}
            for zombie_id in self._rooms[map_id]:
                self._spawn_zombie_loop(map_id, zombie_id)

    async def stop_if_idle(self, map_id: str) -> None:
        if map_channel_hub.subscriber_count(map_id) > 0:
            return
        async with self._lock:
            self._cancel_room_unlocked(map_id)
            self._rooms.pop(map_id, None)

    def _cancel_room_unlocked(self, map_id: str) -> None:
        states = self._rooms.get(map_id)
        if states is None:
            return
        for state in states.values():
            if state.task is not None and not state.task.done():
                state.task.cancel()

    def _spawn_zombie_loop(self, map_id: str, zombie_id: str) -> None:
        states = self._rooms.get(map_id)
        if states is None:
            return
        state = states.get(zombie_id)
        if state is None:
            return
        state.task = asyncio.create_task(
            self._zombie_loop(map_id, zombie_id),
            name=f"zombie-{map_id}-{zombie_id}",
        )

    async def _zombie_loop(self, map_id: str, zombie_id: str) -> None:
        try:
            while map_id in self._rooms and zombie_id in self._rooms.get(map_id, {}):
                if map_channel_hub.subscriber_count(map_id) == 0:
                    return
                states = self._rooms.get(map_id)
                if states is None:
                    return
                state = states.get(zombie_id)
                if state is None or state.in_flight:
                    await self._sleep(0.05)
                    continue

                runtime = game_memory_store.get_zombie_runtime(map_id, zombie_id)
                if runtime is None:
                    return

                state.in_flight = True
                try:
                    world = map_registry.get_world(map_id)
                    grid = world.map.grid
                    heroes = [
                        HeroTarget(hid, pos)
                        for hid, pos in game_memory_store.list_active_hero_targets(
                            map_id
                        )
                    ]
                    ctx = ZombieMovementContext(
                        grid=grid,
                        zombie_position=runtime.position,
                        movement_mode=runtime.movement_mode,
                        heroes=heroes,
                        random_walker=state.random_walker,
                    )
                    nxt = pick_next_zombie_cell(ctx)
                    delay_ms = step_duration_ms(runtime.walk_speed)
                    if nxt is None:
                        await self._sleep(delay_ms / 1000.0)
                        continue

                    try:
                        step = game_memory_store.apply_zombie_step(map_id, zombie_id, nxt)
                    except ZombieNotFoundError:
                        return

                    facing = facing_from_step(step.from_position, step.to_position)
                    await map_channel_hub.broadcast(
                        map_id,
                        {
                            "event": "zombie_move",
                            "map_id": map_id,
                            "zombie_id": step.zombie_id,
                            "from": {
                                "row": step.from_position.row,
                                "col": step.from_position.col,
                            },
                            "to": {
                                "row": step.to_position.row,
                                "col": step.to_position.col,
                            },
                            "facing": facing,
                            "movement_mode": step.movement_mode,
                            "step_duration_ms": delay_ms,
                            "seq": step.seq,
                            "server_ts_ms": int(time.time() * 1000),
                        },
                        exclude=None,
                    )
                    await self._sleep(delay_ms / 1000.0)
                finally:
                    state.in_flight = False
        except asyncio.CancelledError:
            raise


zombie_room_engine = ZombieRoomEngine()