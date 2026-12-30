from __future__ import annotations

import random
from dataclasses import dataclass, field
from typing import Literal

from app.domain.position import GridPosition
from app.game.grid_movement import (
    PersistentRandomWalker,
    chase_step_bfs,
    manhattan_distance,
)

CHASE_ACTIVATION_STEPS = 10
ZombieMovementMode = Literal["random", "chase_hero"]

BASE_STEP_SECONDS = 0.35
MIN_STEP_MS = 200


def step_duration_ms(walk_speed: float) -> int:
    if walk_speed <= 0:
        walk_speed = 0.5
    return max(MIN_STEP_MS, round(BASE_STEP_SECONDS / walk_speed * 1000))


@dataclass
class HeroTarget:
    hero_id: str
    position: GridPosition


def pick_nearest_hero(
    zombie: GridPosition, heroes: list[HeroTarget]
) -> HeroTarget | None:
    if not heroes:
        return None
    return min(
        heroes,
        key=lambda h: (
            manhattan_distance(zombie, h.position),
            h.hero_id,
        ),
    )


@dataclass
class ZombieMovementContext:
    grid: list[list[int]]
    zombie_position: GridPosition
    movement_mode: ZombieMovementMode
    heroes: list[HeroTarget]
    random_walker: PersistentRandomWalker = field(default_factory=PersistentRandomWalker)
    rng: random.Random = field(default_factory=random.Random)


def pick_next_zombie_cell(ctx: ZombieMovementContext) -> GridPosition | None:
    target = pick_nearest_hero(ctx.zombie_position, ctx.heroes)
    if ctx.movement_mode == "random" or target is None:
        return ctx.random_walker.step(ctx.grid, ctx.zombie_position)

    distance = manhattan_distance(ctx.zombie_position, target.position)
    if distance > CHASE_ACTIVATION_STEPS:
        return ctx.random_walker.step(ctx.grid, ctx.zombie_position)

    ctx.random_walker.reset()
    if distance == 0:
        return ctx.random_walker.step(ctx.grid, ctx.zombie_position)
    return chase_step_bfs(
        ctx.grid,
        ctx.zombie_position,
        target.position,
        rng=ctx.rng,
    )


def facing_from_step(
    from_pos: GridPosition, to_pos: GridPosition
) -> Literal["left", "right"] | None:
    if to_pos.col < from_pos.col:
        return "left"
    if to_pos.col > from_pos.col:
        return "right"
    return None