import { gridCellPlacement } from '../../game/map/mapGridLayout'
import styles from './GameMapView.module.css'

export type GridDebugOverlayProps = {
  grid: number[][]
}

export function GridDebugOverlay({ grid }: GridDebugOverlayProps) {
  return (
    <>
      {grid.map((row, rowIndex) =>
        row.map((cell, colIndex) => (
          <div
            key={`${rowIndex}-${colIndex}`}
            className={cell === 1 ? styles.gridCellWalkable : styles.gridCellBlocked}
            style={gridCellPlacement(rowIndex, colIndex)}
          >
            {cell}
          </div>
        )),
      )}
    </>
  )
}