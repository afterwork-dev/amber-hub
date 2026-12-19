/**
 * An app's own part of the Hub address: everything after `/apps/{appId}`, query and hash
 * included, always starting with `/`. `/apps/notes` is `/`, `/apps/notes/n/42?edit=1` is
 * `/n/42?edit=1`. It stays percent-encoded, as in the address bar.
 */
export function appPathFrom(fullPath: string, appId: string): string {
  const base = `/apps/${appId}`
  const rest = fullPath.startsWith(base) ? fullPath.slice(base.length) : ''
  return rest.startsWith('/') ? rest : `/${rest}`
}

/** The Hub address of an app path, the other way round from appPathFrom. */
export function hubPathFor(appId: string, appPath: string): string {
  if (!appPath.startsWith('/')) {
    throw new TypeError(`An app path starts with "/", got ${JSON.stringify(appPath)}`)
  }
  const base = `/apps/${appId}`
  if (appPath === '/') return base
  // "/?q=1" and "/#top" belong to the app's start page, so they follow the base directly.
  if (appPath.startsWith('/?') || appPath.startsWith('/#')) return `${base}${appPath.slice(1)}`
  return `${base}${appPath}`
}
