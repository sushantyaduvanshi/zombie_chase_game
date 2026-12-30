def is_walkable(grid: list[list[int]], row: int, col: int) -> bool:
    if row < 0 or col < 0 or row >= len(grid):
        return False
    row_cells = grid[row]
    if col >= len(row_cells):
        return False
    return row_cells[col] == 1