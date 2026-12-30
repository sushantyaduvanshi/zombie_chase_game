/** Prefix relative API paths (e.g. /static/maps/default.png). Leave origin empty when using Vite proxy. */
export function resolveAssetUrl(path: string): string {
  const origin = import.meta.env.VITE_API_ORIGIN ?? ''
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path
  }
  return `${origin}${path}`
}

export function wsUrl(path = '/ws'): string {
  const origin = import.meta.env.VITE_API_ORIGIN ?? ''
  if (origin) {
    const url = new URL(path, origin)
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
    return url.toString()
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${window.location.host}${path}`
}