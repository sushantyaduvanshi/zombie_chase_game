from dataclasses import dataclass

from app.domain.npcs.appearance import DEFAULT_NPC_SCALE_RATIO
from app.domain.position import GridPosition


@dataclass(frozen=True)
class GameMap:
    id: str
    name: str
    image_path: str
    grid: list[list[int]]
    finish: GridPosition
    npc_scale_ratio: float = DEFAULT_NPC_SCALE_RATIO

    @property
    def height(self) -> int:
        return len(self.grid)

    @property
    def width(self) -> int:
        if not self.grid:
            return 0
        return len(self.grid[0])

    def __post_init__(self) -> None:
        if self.height == 0:
            raise ValueError("map grid must have at least one row")
        row_width = self.width
        if row_width == 0:
            raise ValueError("map grid rows must not be empty")
        for row_index, row in enumerate(self.grid):
            if len(row) != row_width:
                raise ValueError(
                    f"map grid row {row_index} has width {len(row)}, expected {row_width}"
                )
            for col_index, cell in enumerate(row):
                if cell not in (0, 1):
                    raise ValueError(
                        f"map grid cell at ({row_index}, {col_index}) must be 0 or 1"
                    )

    def is_walkable(self, row: int, col: int) -> bool:
        if row < 0 or col < 0 or row >= self.height or col >= self.width:
            return False
        return self.grid[row][col] == 1