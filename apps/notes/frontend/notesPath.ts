/** Where in the app the user is, read from the app's part of the Hub address. */
export type NotesRoute = { name: 'home' } | { name: 'page'; id: string; editing: boolean }

const PAGE_PATH = /^\/n\/([^/]+)(\/edit)?\/?$/

export function parseNotesPath(path: string): NotesRoute {
  const pathname = path.split(/[?#]/, 1)[0] ?? '/'
  const match = PAGE_PATH.exec(pathname)
  if (!match) return { name: 'home' }
  try {
    return { name: 'page', id: decodeURIComponent(match[1]!), editing: match[2] !== undefined }
  } catch {
    // A malformed escape, typed or cut short by hand: there's no such page.
    return { name: 'home' }
  }
}

export function pagePath(id: string, editing = false): string {
  return `/n/${encodeURIComponent(id)}${editing ? '/edit' : ''}`
}
