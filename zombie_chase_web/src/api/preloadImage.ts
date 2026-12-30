import { resolveAssetUrl } from './resolveAssetUrl'

export function preloadImage(relativeOrAbsoluteUrl: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve()
    img.onerror = () => reject(new Error('Failed to load map image'))
    img.src = resolveAssetUrl(relativeOrAbsoluteUrl)
  })
}