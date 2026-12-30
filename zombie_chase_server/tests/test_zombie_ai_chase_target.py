import random

from app.domain.position import GridPosition
from app.game.grid_movement import PersistentRandomWalker, manhattan_distance
from app.game.zombie_strategies import (
    CHASE_ACTIVATION_STEPS,
    HeroTarget,
    ZombieMovementContext,
    pick_nearest_hero,
    pick_next_zombie_cell,
)


SIMPLE_GRID = [
    [1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1],
]


def test_pick_nearest_hero_by_manhattan_then_id() -> None:
    zombie = GridPosition(2, 2)
    heroes = [
        HeroTarget("b", GridPosition(2, 4)),
        HeroTarget("a", GridPosition(0, 2)),
    ]
    nearest = pick_nearest_hero(zombie, heroes)
    assert nearest is not None
    assert nearest.hero_id == "a"
    assert manhattan_distance(zombie, nearest.position) == 2


def test_chase_hero_moves_toward_nearest_when_within_range() -> None:
    grid = [row[:] for row in SIMPLE_GRID]
    zombie = GridPosition(1, 1)
    heroes = [HeroTarget("h1", GridPosition(1, 3))]
    assert manhattan_distance(zombie, heroes[0].position) <= CHASE_ACTIVATION_STEPS

    ctx = ZombieMovementContext(
        grid=grid,
        zombie_position=zombie,
        movement_mode="chase_hero",
        heroes=heroes,
        rng=random.Random(42),
    )
    nxt = pick_next_zombie_cell(ctx)
    assert nxt is not None
    assert nxt.col > zombie.col or nxt.row != zombie.row


def test_chase_hero_random_step_when_on_same_cell_as_target() -> None:
    grid = [row[:] for row in SIMPLE_GRID]
    zombie = GridPosition(1, 2)
    heroes = [HeroTarget("h1", GridPosition(1, 2))]
    walker = PersistentRandomWalker()
    walker._rng = random.Random(0)
    ctx = ZombieMovementContext(
        grid=grid,
        zombie_position=zombie,
        movement_mode="chase_hero",
        heroes=heroes,
        random_walker=walker,
        rng=random.Random(0),
    )
    nxt = pick_next_zombie_cell(ctx)
    assert nxt is not None
    assert (nxt.row, nxt.col) != (zombie.row, zombie.col)


def test_chase_hero_random_when_no_active_heroes() -> None:
    grid = [row[:] for row in SIMPLE_GRID]
    walker = PersistentRandomWalker()
    walker._rng = random.Random(1)
    ctx = ZombieMovementContext(
        grid=grid,
        zombie_position=GridPosition(1, 1),
        movement_mode="chase_hero",
        heroes=[],
        random_walker=walker,
        rng=random.Random(1),
    )
    nxt = pick_next_zombie_cell(ctx)
    assert nxt is not None
    assert (nxt.row, nxt.col) != (1, 1)