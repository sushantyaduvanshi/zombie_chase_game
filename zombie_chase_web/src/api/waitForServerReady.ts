import { fetchBootstrap } from './fetchBootstrap'
import { fetchHealth } from './fetchHealth'
import { connectAndPing } from './gameSocket'
import { preloadImage } from './preloadImage'
import type { GameBootstrapDto } from './types'

export type ServerReadyResult = {
  bootstrap: GameBootstrapDto
}

const MIN_LOADER_MS = 3_000

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

async function fetchBootstrapAndPreload(): Promise<ServerReadyResult> {
  await fetchHealth()
  const bootstrap = await fetchBootstrap()
  await preloadImage(bootstrap.map.image_url)
  return { bootstrap }
}

/** Health + bootstrap + map preload only (no WebSocket). Used for initial app load. */
export async function waitForBootstrapReady(): Promise<ServerReadyResult> {
  const [result] = await Promise.all([fetchBootstrapAndPreload(), delay(MIN_LOADER_MS)])
  return result
}

/** Verify gameplay WebSocket before multiplayer join. */
export async function verifyWebSocketReady(): Promise<void> {
  await connectAndPing()
}

/** @deprecated Use waitForBootstrapReady; kept for callers that still expect WS at load. */
export async function waitForServerReady(): Promise<ServerReadyResult> {
  const [result] = await Promise.all([
    (async () => {
      const ready = await fetchBootstrapAndPreload()
      await connectAndPing()
      return ready
    })(),
    delay(MIN_LOADER_MS),
  ])
  return result
}