/**
 * The app's addresses: `/` is the overview, `/assets/{id}` one asset's transactions. Read from
 * the app's part of the Hub address (AppContext.path), so a reload or a bookmark opens the same
 * asset, and back and forward move between the two.
 */
const ASSET_PATH = /^\/assets\/([^/]+)\/?$/

/** The asset the path names, or null for the overview (and for anything it doesn't know). */
export function assetIdFromPath(path: string): string | null {
  const pathname = path.split(/[?#]/, 1)[0] ?? '/'
  const match = ASSET_PATH.exec(pathname)
  if (!match) return null
  try {
    return decodeURIComponent(match[1]!)
  } catch {
    // A malformed escape, typed or cut short by hand: there's no such asset.
    return null
  }
}

export function assetPath(assetId: string): string {
  return `/assets/${encodeURIComponent(assetId)}`
}
