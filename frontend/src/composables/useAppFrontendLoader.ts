import { ref, type Ref } from 'vue'
import { buildAppResourceUrl } from '../services/appService'
import { dynamicImport } from './dynamicImport'

export interface AppNavigateOptions {
  replace?: boolean
}

/** What an app's mount() receives: the SDK's AppContext (developer.md, "The mount/unmount contract"). */
export interface AppMountContext {
  appId: string
  /** The app's own part of the Hub address, such as `/n/42`. Read it when needed: it's live. */
  readonly path: string
  navigate(path: string, options?: AppNavigateOptions): void
  onPathChange(listener: (path: string) => void): () => void
}

export interface AppFrontendModule {
  mount(root: ShadowRoot, context: AppMountContext): void
  unmount(root: ShadowRoot): void
}

/** How the loader reads and moves the app's path; the host wires it to the Hub router. */
export interface AppNavigation {
  getPath(): string
  navigate(path: string, replace: boolean): void
}

export interface UseAppFrontendLoader {
  load(appId: string, entry: string): Promise<void>
  unload(): Promise<void>
  /** Tells the mounted app that its path is now `path`, if that's a change. */
  notifyPath(path: string): void
  loading: Ref<boolean>
  error: Ref<string | null>
}

const staticNavigation: AppNavigation = { getPath: () => '/', navigate: () => undefined }

interface Visit {
  active: boolean
  lastPath: string
  listeners: Set<(path: string) => void>
}

export function useAppFrontendLoader(
  container: Ref<HTMLElement | null>,
  navigation: AppNavigation = staticNavigation,
): UseAppFrontendLoader {
  const loading = ref(false)
  const error = ref<string | null>(null)
  let currentModule: AppFrontendModule | null = null
  let shadowRoot: ShadowRoot | null = null
  let visit: Visit | null = null

  function getOrCreateShadowRoot(): ShadowRoot {
    if (!shadowRoot) {
      if (!container.value) {
        throw new Error('No container element to mount the app frontend into')
      }
      shadowRoot = container.value.attachShadow({ mode: 'open' })
    }
    return shadowRoot
  }

  /** One context per mount. Once that visit ends, its navigate and listeners go quiet. */
  function createContext(appId: string, current: Visit): AppMountContext {
    return {
      appId,
      get path() {
        return navigation.getPath()
      },
      navigate(path, options) {
        if (typeof path !== 'string' || !path.startsWith('/')) {
          throw new TypeError(
            `navigate() takes a path starting with "/", got ${JSON.stringify(path)}`,
          )
        }
        if (current.active) navigation.navigate(path, options?.replace === true)
      },
      onPathChange(listener) {
        if (current.active) current.listeners.add(listener)
        return () => {
          current.listeners.delete(listener)
        }
      },
    }
  }

  function endVisit(): void {
    if (visit) {
      visit.active = false
      visit.listeners.clear()
    }
    visit = null
  }

  async function unload(): Promise<void> {
    endVisit()
    if (currentModule && shadowRoot) {
      currentModule.unmount(shadowRoot)
    }
    currentModule = null
  }

  async function load(appId: string, entry: string): Promise<void> {
    await unload()
    loading.value = true
    error.value = null

    try {
      const module = (await dynamicImport(buildAppResourceUrl(appId, entry))) as AppFrontendModule

      const root = getOrCreateShadowRoot()
      const current: Visit = { active: true, lastPath: navigation.getPath(), listeners: new Set() }
      visit = current
      module.mount(root, createContext(appId, current))
      currentModule = module
    } catch (err) {
      endVisit()
      error.value = err instanceof Error ? err.message : 'Failed to load app frontend'
    } finally {
      loading.value = false
    }
  }

  function notifyPath(path: string): void {
    if (!visit || path === visit.lastPath) return
    visit.lastPath = path
    for (const listener of [...visit.listeners]) {
      try {
        listener(path)
      } catch (err) {
        // One app's broken listener mustn't stop the others or break the Hub's navigation.
        console.error('An app path listener threw:', err)
      }
    }
  }

  return { load, unload, notifyPath, loading, error }
}
