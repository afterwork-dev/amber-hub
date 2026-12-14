/**
 * Where in the app the user is, as a path such as `/n/42/edit`, and how to move. Kept in memory
 * for now: once the Hub gives apps addresses of their own, the app's context takes its place.
 */
export interface NotesLocation {
  readonly path: string
  navigate(path: string): void
  /** Calls `listener` with every new path; returns a function that stops it. */
  onPathChange(listener: (path: string) => void): () => void
}

export function memoryLocation(start = '/'): NotesLocation {
  const listeners = new Set<(path: string) => void>()
  const location = {
    path: start,
    navigate(next: string) {
      if (next === location.path) return
      location.path = next
      listeners.forEach((listener) => listener(next))
    },
    onPathChange(listener: (path: string) => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
  return location
}
