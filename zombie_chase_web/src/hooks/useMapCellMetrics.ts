import { useEffect, useState, type RefObject } from 'react'

export type MapCellMetrics = {
  stageWidth: number
  stageHeight: number
  cellWidth: number
  cellHeight: number
}

const DEFAULT_METRICS: MapCellMetrics = {
  stageWidth: 0,
  stageHeight: 0,
  cellWidth: 0,
  cellHeight: 0,
}

export function useMapCellMetrics(
  stageRef: RefObject<HTMLElement | null>,
  mapWidth: number,
  mapHeight: number,
): MapCellMetrics {
  const [metrics, setMetrics] = useState<MapCellMetrics>(DEFAULT_METRICS)

  useEffect(() => {
    const el = stageRef.current
    if (!el || mapWidth < 1 || mapHeight < 1) return

    const measure = () => {
      const stageWidth = el.clientWidth
      const stageHeight = el.clientHeight
      setMetrics({
        stageWidth,
        stageHeight,
        cellWidth: stageWidth / mapWidth,
        cellHeight: stageHeight / mapHeight,
      })
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [stageRef, mapWidth, mapHeight])

  return metrics
}