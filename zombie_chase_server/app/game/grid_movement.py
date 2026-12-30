from __future__ import annotations

import random
from dataclasses import dataclass
from typing import Callable

from app.domain.position import GridPosition
from app.game.grid_walkability import is_walkable

CARDINAL_DIRECTIONS: tuple[tuple[int, int], ...] = (
    (-1, 0),
    (1, 0),
    (0, -1),
    (0, 1),
)

ShuffleFn = Callable[[list], None]


def manhattan_distance(a: GridPosition, b: GridPosition) -> int:
    return abs(a.row - b.row) + abs(a.col - b.col)


def _shuffle(items: list, rng: random.Random) -> list:
    rng.shuffle(items)
    return items


def step_in_direction(from_pos: GridPosition, dr: int, dc: int) -> GridPosition:
    return GridPosition(from_pos.row + dr, from_pos.col + dc)


@dataclass
class PersistentRandomWalker:
    _heading: tuple[int, int] | None = None
    _rng: random.Random | None = None

    def __post_init__(self) -> None:
        if self._rng is None:
            self._rng = random.Random()

    def step(self, grid: list[list[int]], from_pos: GridPosition) -> GridPosition | None:
        rng = self._rng
        assert rng is not None
        if self._heading is not None:
            dr, dc = self._heading
            next_pos = step_in_direction(from_pos, dr, dc)
            if is_walkable(grid, next_pos.row, next_pos.col):
                return next_pos
            self._heading = None

        choices: list[tuple[tuple[int, int], GridPosition]] = []
        for dr, dc in _shuffle(list(CARDINAL_DIRECTIONS), rng):
            next_pos = step_in_direction(from_pos, dr, dc)
            if is_walkable(grid, next_pos.row, next_pos.col):
                choices.append(((dr, dc), next_pos))
        if not choices:
            return None
        heading, next_pos = rng.choice(choices)
        self._heading = heading
        return next_pos

    def reset(self) -> None:
        self._heading = None


def chase_step_bfs(
    grid: list[list[int]],
    from_pos: GridPosition,
    target: GridPosition,
    *,
    rng: random.Random | None = None,
) -> GridPosition | None:
    if from_pos.row == target.row and from_pos.col == target.col:
        return None

    random_source = rng or random.Random()

    def key(p: GridPosition) -> str:
        return f"{p.row},{p.col}"

    visited: set[str] = {key(from_pos)}
    parent: dict[str, GridPosition] = {}
    queue: list[GridPosition] = [from_pos]

    while queue:
        current = queue.pop(0)
        if current.row == target.row and current.col == target.col:
            step = current
            while True:
                p = parent.get(key(step))
                if p is None or (p.row == from_pos.row and p.col == from_pos.col):
                    return step
                step = p
        for dr, dc in _shuffle(list(CARDINAL_DIRECTIONS), random_source):
            next_pos = GridPosition(current.row + dr, current.col + dc)
            if not is_walkable(grid, next_pos.row, next_pos.col):
                continue
            k = key(next_pos)
            if k in visited:
                continue
            visited.add(k)
            parent[k] = current
            queue.append(next_pos)
    return None