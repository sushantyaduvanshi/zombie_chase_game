import { HeroAvatar } from '../../assets/npcs/HeroAvatar'
import { ZombieAvatar } from '../../assets/npcs/ZombieAvatar'
import { resolveAssetUrl } from '../../api/resolveAssetUrl'
import type { NpcAppearanceDto } from '../../api/types'
import { HeroNpc } from '../../game/npcs/HeroNpc'
import type { HeroRenderState, ZombieRenderState } from '../../game/npcs/npcRenderState'
import type { ZombieNpc } from '../../game/npcs/ZombieNpc'
import styles from './GameMapView.module.css'

export type NpcMapRendererProps = {
  appearance: NpcAppearanceDto
  state: HeroRenderState | ZombieRenderState
  npc: HeroNpc | ZombieNpc
  lookTiltDeg?: number
  zombieChaseTint?: boolean
}

function urlForState(
  appearance: NpcAppearanceDto,
  state: HeroRenderState | ZombieRenderState,
): string | null | undefined {
  if (state === 'dead' && appearance.dead_url) return appearance.dead_url
  if (
    (state === 'walking' || state === 'shuffling' || state === 'attacking') &&
    appearance.run_url
  ) {
    return appearance.run_url
  }
  if (
    (state === 'idle' ||
      state === 'hurt' ||
      state === 'stunned' ||
      state === 'disintegrating') &&
    appearance.idle_url
  ) {
    return appearance.idle_url
  }
  return null
}

export function NpcMapRenderer({
  appearance,
  state,
  npc,
  lookTiltDeg,
  zombieChaseTint,
}: NpcMapRendererProps) {
  const url = urlForState(appearance, state)
  if (url) {
    return (
      <img
        className={styles.entitySpriteImage}
        src={resolveAssetUrl(url)}
        alt=""
        draggable={false}
      />
    )
  }

  if (npc instanceof HeroNpc) {
    return (
      <HeroAvatar
        state={state as HeroRenderState}
        npc={npc}
        lookTiltDeg={lookTiltDeg}
      />
    )
  }

  return (
    <ZombieAvatar
      state={state as ZombieRenderState}
      npc={npc}
      chaseTint={zombieChaseTint}
    />
  )
}

/** @deprecated use explicit render state */
export function npcStateFromMoving(isMoving: boolean, kind: 'hero' | 'zombie'): HeroRenderState | ZombieRenderState {
  if (kind === 'hero') return isMoving ? 'walking' : 'idle'
  return isMoving ? 'shuffling' : 'idle'
}