import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

vi.mock('../dynamicImport', () => ({
  dynamicImport: vi.fn(),
}))

import { dynamicImport } from '../dynamicImport'
import { useAppFrontendLoader, type AppMountContext } from '../useAppFrontendLoader'

describe('useAppFrontendLoader', () => {
  let fakeShadowRoot: { id: string }
  let fakeContainer: { attachShadow: ReturnType<typeof vi.fn> }

  beforeEach(() => {
    vi.clearAllMocks()
    fakeShadowRoot = { id: 'shadow-root' }
    fakeContainer = { attachShadow: vi.fn().mockReturnValue(fakeShadowRoot) }
  })

  function createLoader() {
    const container = ref(fakeContainer as unknown as HTMLElement)
    return { container, loader: useAppFrontendLoader(container) }
  }

  it("imports the entry's resource URL directly and calls mount with the shadow root", async () => {
    const mountFn = vi.fn()
    vi.mocked(dynamicImport).mockResolvedValue({ mount: mountFn, unmount: vi.fn() })

    const { loader } = createLoader()
    await loader.load('widget-app', 'frontend/index.js')

    expect(dynamicImport).toHaveBeenCalledWith('/resources/widget-app/frontend/frontend/index.js')
    expect(mountFn).toHaveBeenCalledWith(
      fakeShadowRoot,
      expect.objectContaining({ appId: 'widget-app', path: '/' }),
    )
    expect(loader.loading.value).toBe(false)
    expect(loader.error.value).toBeNull()
  })

  it('unmounts the previously mounted module before mounting a new one', async () => {
    const firstUnmount = vi.fn()
    const secondMount = vi.fn()
    vi.mocked(dynamicImport)
      .mockResolvedValueOnce({ mount: vi.fn(), unmount: firstUnmount })
      .mockResolvedValueOnce({ mount: secondMount, unmount: vi.fn() })

    const { loader } = createLoader()
    await loader.load('widget-app', 'frontend/index.js')
    await loader.load('other-app', 'frontend/index.js')

    expect(firstUnmount).toHaveBeenCalledWith(fakeShadowRoot)
    expect(firstUnmount).toHaveBeenCalledTimes(1)
    expect(secondMount).toHaveBeenCalledWith(
      fakeShadowRoot,
      expect.objectContaining({ appId: 'other-app' }),
    )
  })

  it('surfaces an import failure as an error state rather than an unhandled rejection', async () => {
    vi.mocked(dynamicImport).mockRejectedValue(
      new Error('Failed to fetch dynamically imported module'),
    )

    const { loader } = createLoader()
    await loader.load('widget-app', 'frontend/index.js')

    expect(loader.error.value).toBe('Failed to fetch dynamically imported module')
    expect(loader.loading.value).toBe(false)
  })

  it('surfaces a thrown mount error as an error state rather than an unhandled rejection', async () => {
    vi.mocked(dynamicImport).mockResolvedValue({
      mount: vi.fn().mockImplementation(() => {
        throw new Error('mount blew up')
      }),
      unmount: vi.fn(),
    })

    const { loader } = createLoader()
    await loader.load('widget-app', 'frontend/index.js')

    expect(loader.error.value).toBe('mount blew up')
  })

  it('explicit teardown calls unmount exactly once', async () => {
    const unmountFn = vi.fn()
    vi.mocked(dynamicImport).mockResolvedValue({ mount: vi.fn(), unmount: unmountFn })

    const { loader } = createLoader()
    await loader.load('widget-app', 'frontend/index.js')
    await loader.unload()
    await loader.unload()

    expect(unmountFn).toHaveBeenCalledTimes(1)
    expect(unmountFn).toHaveBeenCalledWith(fakeShadowRoot)
  })

  describe('app paths', () => {
    function createNavigatingLoader(initialPath = '/') {
      const navigation = { path: initialPath, navigate: vi.fn() }
      const container = ref(fakeContainer as unknown as HTMLElement)
      const loader = useAppFrontendLoader(container, {
        getPath: () => navigation.path,
        navigate: navigation.navigate,
      })
      return { loader, navigation }
    }

    async function mountedContext(loader: ReturnType<typeof useAppFrontendLoader>) {
      const mountFn = vi.fn()
      vi.mocked(dynamicImport).mockResolvedValue({ mount: mountFn, unmount: vi.fn() })
      await loader.load('notes', 'frontend/index.js')
      return mountFn.mock.calls[0]![1] as AppMountContext
    }

    it('gives the app its live path', async () => {
      const { loader, navigation } = createNavigatingLoader('/n/42')
      const context = await mountedContext(loader)

      expect(context.path).toBe('/n/42')
      navigation.path = '/n/43'
      expect(context.path).toBe('/n/43')
    })

    it('hands navigate calls to the Hub, with replace when asked', async () => {
      const { loader, navigation } = createNavigatingLoader()
      const context = await mountedContext(loader)

      context.navigate('/n/42')
      context.navigate('/?q=tax', { replace: true })

      expect(navigation.navigate).toHaveBeenNthCalledWith(1, '/n/42', false)
      expect(navigation.navigate).toHaveBeenNthCalledWith(2, '/?q=tax', true)
    })

    it('throws for a path that does not start with a slash', async () => {
      const { loader, navigation } = createNavigatingLoader()
      const context = await mountedContext(loader)

      expect(() => context.navigate('n/42')).toThrow(TypeError)
      expect(() => context.navigate('https://example.com')).toThrow(TypeError)
      expect(navigation.navigate).not.toHaveBeenCalled()
    })

    it('tells path listeners about a new path once, and stops when asked', async () => {
      const { loader } = createNavigatingLoader()
      const context = await mountedContext(loader)
      const first = vi.fn()
      const second = vi.fn()
      context.onPathChange(first)
      const stopSecond = context.onPathChange(second)

      loader.notifyPath('/n/42')
      loader.notifyPath('/n/42')
      stopSecond()
      loader.notifyPath('/')

      expect(first.mock.calls).toEqual([['/n/42'], ['/']])
      expect(second.mock.calls).toEqual([['/n/42']])
    })

    it('keeps telling the other listeners when one throws', async () => {
      const { loader } = createNavigatingLoader()
      const context = await mountedContext(loader)
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
      const after = vi.fn()
      context.onPathChange(() => {
        throw new Error('broken listener')
      })
      context.onPathChange(after)

      loader.notifyPath('/n/42')

      expect(after).toHaveBeenCalledWith('/n/42')
      expect(consoleError).toHaveBeenCalled()
      consoleError.mockRestore()
    })

    it('goes quiet once the visit ends: no listeners, no navigation', async () => {
      const { loader, navigation } = createNavigatingLoader()
      const context = await mountedContext(loader)
      const listener = vi.fn()
      context.onPathChange(listener)

      await loader.unload()
      loader.notifyPath('/n/42')
      context.navigate('/n/43')
      context.onPathChange(listener)
      loader.notifyPath('/n/44')

      expect(listener).not.toHaveBeenCalled()
      expect(navigation.navigate).not.toHaveBeenCalled()
    })

    it("doesn't tell the next app about the previous app's listeners", async () => {
      const { loader } = createNavigatingLoader()
      const first = await mountedContext(loader)
      const listener = vi.fn()
      first.onPathChange(listener)

      await mountedContext(loader)
      loader.notifyPath('/n/42')

      expect(listener).not.toHaveBeenCalled()
    })
  })
})
