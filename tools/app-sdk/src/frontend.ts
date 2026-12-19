export interface AppNavigateOptions {
  /** Replace the current history entry instead of adding one, e.g. for a filter as you type. */
  replace?: boolean
}

export interface AppContext {
  appId: string
  /**
   * Your App's own part of the Hub address: everything after `/apps/{appId}`, query and hash
   * included, always starting with `/`. At `/apps/notes` it's `/`; at `/apps/notes/n/42?edit=1`
   * it's `/n/42?edit=1`. It stays percent-encoded, as in the address bar. It's live: read it when
   * you need it rather than copying it at mount.
   */
  readonly path: string
  /**
   * Moves the Hub to another of your App's paths, such as `navigate('/n/42')`, adding a browser
   * history entry (or replacing it with `{ replace: true }`). Your App stays mounted: the change
   * reaches you through `onPathChange`, like back and forward do. Throws a TypeError for a path
   * that doesn't start with `/`.
   */
  navigate(path: string, options?: AppNavigateOptions): void
  /**
   * Calls `listener` with the new path whenever it changes while your App is mounted: after
   * `navigate`, back and forward, or when the Hub itself moves to another of your paths (its
   * menu link to your App, for one). Returns a function that stops it. Listeners end with the
   * visit, so there's nothing to clean up at unmount.
   */
  onPathChange(listener: (path: string) => void): () => void
}

export type AppMount = (root: ShadowRoot, context: AppContext) => void
export type AppUnmount = (root: ShadowRoot) => void
