const REQUEST_TIMEOUT_MS = 5_000

export async function fetchHealth(): Promise<void> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const res = await fetch('/health', { signal: controller.signal })
    if (!res.ok) {
      throw new Error(`Health check failed (${res.status})`)
    }
    const body = (await res.json()) as { status?: string }
    if (body.status !== 'ok') {
      throw new Error('Health check returned unexpected payload')
    }
  } finally {
    window.clearTimeout(timeout)
  }
}