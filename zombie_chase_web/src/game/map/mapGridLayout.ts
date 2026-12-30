import type { CSSProperties } from 'react'
import type { GridPosition } from '../../api/types'

/** Shared column/row tracks for map image, debug tiles, and entities. */
export function mapGridTemplateStyle(width: number, height: number): CSSProperties {
  return {
    gridTemplateColumns: `repeat(${width}, minmax(0, 1fr))`,
    gridTemplateRows: `repeat(${height}, minmax(0, 1fr))`,
  }
}

/** Absolute anchor at bottom-center of a grid cell (entity layer is inset 0). */
export function gridToAnchorStyle(
  position: GridPosition,
  mapWidth: number,
  mapHeight: number,
  options?: { flipHorizontal?: boolean },
): CSSProperties {
  const flip = options?.flipHorizontal ? ' scaleX(-1)' : ''
  return {
    position: 'absolute',
    left: `${((position.col + 0.5) / mapWidth) * 100}%`,
    top: `${((position.row + 1) / mapHeight) * 100}%`,
    transform: `translate(-50%, -100%)${flip}`,
  }
}

export function gridCellPlacement(row: number, col: number): CSSProperties {
  return {
    gridColumn: col + 1,
    gridRow: row + 1,
  }
}

export type CellCorner = 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight'

/** Anchor a marker on a cell corner (map-relative percentages). */
export function gridToCellCornerStyle(
  position: GridPosition,
  mapWidth: number,
  mapHeight: number,
  corner: CellCorner = 'topRight',
): CSSProperties {
  const leftFrac =
    corner === 'topRight' || corner === 'bottomRight'
      ? (position.col + 1) / mapWidth
      : position.col / mapWidth
  const topFrac =
    corner === 'bottomLeft' || corner === 'bottomRight'
      ? (position.row + 1) / mapHeight
      : position.row / mapHeight

  const translateX = corner === 'topRight' || corner === 'bottomRight' ? '-92%' : '8%'
  const translateY = corner === 'bottomLeft' || corner === 'bottomRight' ? '-92%' : '8%'

  return {
    position: 'absolute',
    left: `${leftFrac * 100}%`,
    top: `${topFrac * 100}%`,
    transform: `translate(${translateX}, ${translateY})`,
    pointerEvents: 'none',
  }
}