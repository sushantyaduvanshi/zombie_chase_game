/** Matches server: grid[row][col] === 1 is walkable. */
export function isWalkable(grid: number[][], row: number, col: number): boolean {
  if (row < 0 || col < 0 || row >= grid.length) {
    return false
  }
  const rowCells = grid[row]
  if (col >= rowCells.length) {
    return false
  }
  return rowCells[col] === 1
}