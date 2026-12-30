import type { GameBootstrapDto, NpcInstanceDto } from './types'
import {
  NPC_SCALE_RATIO_MAX,
  NPC_SCALE_RATIO_MIN,
} from './types'

const REQUEST_TIMEOUT_MS = 5_000

function isValidScaleRatio(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    value >= NPC_SCALE_RATIO_MIN &&
    value <= NPC_SCALE_RATIO_MAX
  )
}

function assertAppearance(
  raw: Record<string, unknown> | undefined,
  label: string,
): void {
  if (raw === undefined) return
  if (typeof raw !== 'object' || raw === null) {
    throw new Error(`Bootstrap ${label} appearance invalid`)
  }
  if (typeof raw.visual_id !== 'string' || raw.visual_id.length === 0) {
    throw new Error(`Bootstrap ${label} appearance.visual_id invalid`)
  }
  if (raw.scale_ratio !== undefined && raw.scale_ratio !== null && !isValidScaleRatio(raw.scale_ratio)) {
    throw new Error(`Bootstrap ${label} appearance.scale_ratio out of range`)
  }
}

function isGridPosition(v: unknown): v is { row: number; col: number } {
  return (
    typeof v === 'object' &&
    v !== null &&
    typeof (v as { row: unknown }).row === 'number' &&
    typeof (v as { col: unknown }).col === 'number'
  )
}

function assertNpcId(raw: Record<string, unknown>, label: string): void {
  if (typeof raw.id !== 'string' || raw.id.length === 0) {
    throw new Error(`Bootstrap ${label} id invalid`)
  }
}

function parseNpcInstance(raw: unknown, label: string): NpcInstanceDto {
  if (typeof raw !== 'object' || raw === null) {
    throw new Error(`Bootstrap ${label} invalid`)
  }
  const entry = raw as Record<string, unknown>
  assertNpcId(entry, label)
  if (!isGridPosition(entry.position)) {
    throw new Error(`Bootstrap ${label} position invalid`)
  }
  const kind = entry.kind
  if (kind === 'zombie') {
    const movementMode = entry.movement_mode
    if (
      movementMode !== undefined &&
      movementMode !== 'random' &&
      movementMode !== 'chase_hero'
    ) {
      throw new Error(`Bootstrap ${label} movement_mode invalid`)
    }
    assertAppearance(entry.appearance as Record<string, unknown> | undefined, label)
    return raw as NpcInstanceDto
  }
  if (kind === 'hero') {
    assertAppearance(entry.appearance as Record<string, unknown> | undefined, label)
    return raw as NpcInstanceDto
  }
  throw new Error(`Bootstrap ${label} kind invalid`)
}

function parseBootstrap(data: unknown): GameBootstrapDto {
  if (typeof data !== 'object' || data === null) {
    throw new Error('Invalid bootstrap response')
  }
  const root = data as Record<string, unknown>
  const map = root.map as Record<string, unknown> | undefined
  const spawnTemplates = root.spawn_templates as Record<string, unknown> | undefined
  if (!map || !spawnTemplates) {
    throw new Error('Bootstrap missing map or spawn_templates')
  }
  if (!isGridPosition(map.finish)) {
    throw new Error('Bootstrap map.finish invalid')
  }
  const heroTemplate = spawnTemplates.hero as Record<string, unknown>
  if (!heroTemplate || !isGridPosition(heroTemplate.position)) {
    throw new Error('Bootstrap spawn_templates.hero invalid')
  }
  if (heroTemplate.lives !== undefined) {
    throw new Error('Bootstrap spawn_templates.hero must not include lives')
  }
  const npcList = spawnTemplates.npcs
  if (!Array.isArray(npcList)) {
    throw new Error('Bootstrap spawn_templates.npcs must be an array')
  }
  npcList.forEach((entry, index) => {
    parseNpcInstance(entry, `spawn_templates.npcs[${index}]`)
  })
  const rendering = map.rendering as Record<string, unknown> | undefined
  if (
    rendering !== undefined &&
    rendering !== null &&
    rendering.npc_scale_ratio !== undefined &&
    !isValidScaleRatio(rendering.npc_scale_ratio)
  ) {
    throw new Error('Bootstrap map.rendering.npc_scale_ratio out of range')
  }
  assertAppearance(
    heroTemplate.appearance as Record<string, unknown> | undefined,
    'spawn_templates.hero',
  )
  return data as GameBootstrapDto
}

export async function fetchBootstrap(): Promise<GameBootstrapDto> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const res = await fetch('/game/bootstrap', { signal: controller.signal })
    if (!res.ok) {
      throw new Error(`Bootstrap failed (${res.status})`)
    }
    return parseBootstrap(await res.json())
  } finally {
    window.clearTimeout(timeout)
  }
}