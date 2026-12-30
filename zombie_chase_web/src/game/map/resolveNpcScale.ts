import {
  DEFAULT_NPC_SCALE_RATIO,
  type MapDto,
  NPC_SCALE_RATIO_MAX,
  NPC_SCALE_RATIO_MIN,
  type NpcAppearanceDto,
} from '../../api/types'
import type { MapCellMetrics } from '../../hooks/useMapCellMetrics'

export function mapNpcScaleRatio(map: MapDto): number {
  const ratio = map.rendering?.npc_scale_ratio ?? DEFAULT_NPC_SCALE_RATIO
  return clampScaleRatio(ratio)
}

export function resolveNpcScaleRatio(
  map: MapDto,
  appearance?: NpcAppearanceDto | null,
): number {
  if (appearance?.scale_ratio != null) {
    return clampScaleRatio(appearance.scale_ratio)
  }
  return mapNpcScaleRatio(map)
}

export function clampScaleRatio(ratio: number): number {
  return Math.min(NPC_SCALE_RATIO_MAX, Math.max(NPC_SCALE_RATIO_MIN, ratio))
}

export function cellMinDimension(metrics: MapCellMetrics): number {
  if (metrics.cellWidth <= 0 || metrics.cellHeight <= 0) {
    return 0
  }
  return Math.min(metrics.cellWidth, metrics.cellHeight)
}

export function cellSpriteSizePx(
  metrics: MapCellMetrics,
  scaleRatio: number,
): number {
  const cellMin = cellMinDimension(metrics)
  if (cellMin <= 0) return 48
  return Math.max(16, cellMin * clampScaleRatio(scaleRatio))
}