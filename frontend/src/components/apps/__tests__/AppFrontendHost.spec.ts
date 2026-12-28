import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref, type Ref } from 'vue'
import AppFrontendHost from '../AppFrontendHost.vue'

vi.mock('../../../composables/useAppFrontendLoader', () => ({
  useAppFrontendLoader: vi.fn(),
}))

import { useAppFrontendLoader } from '../../../composables/useAppFrontendLoader'

function flushPromises() {
  return new Promise((resolve) => setTimeout(resolve, 0))
}

describe('AppFrontendHost', () => {
  let load: ReturnType<typeof vi.fn>
  let unload: ReturnType<typeof vi.fn>
  let notifyPath: ReturnType<typeof vi.fn>
  let loading: Ref<boolean>
  let error: Ref<string | null>

  beforeEach(() => {
    vi.clearAllMocks()
    load = vi.fn().mockResolvedValue(undefined)
    unload = vi.fn().mockResolvedValue(undefined)
    notifyPath = vi.fn()
    loading = ref(false)
    error = ref(null)
    vi.mocked(useAppFrontendLoader).mockReturnValue({ load, unload, notifyPath, loading, error })
  })

  it('shows a centred AmberUI loading state while the load is pending', async () => {
    loading.value = true
    const wrapper = mount(AppFrontendHost, {
      props: { appId: 'widget-app', entry: 'frontend/index.js' },
    })
    await flushPromises()

    const status = wrapper.get('[role="status"]')
    expect(status.classes()).toContain('amber-loading-state')
    expect(status.find('.amber-spinner--32').exists()).toBe(true)
    expect(status.text()).toBe('Loading…')
  })

  it('names the app in the loading state when its name is given', async () => {
    loading.value = true
    const wrapper = mount(AppFrontendHost, {
      props: { appId: 'widget-app', entry: 'frontend/index.js', appName: 'Widget' },
    })
    await flushPromises()

    expect(wrapper.get('[role="status"]').text()).toBe('Loading Widget…')
  })

  it("passes the component's own container element to the loader and calls load with appId/entry", async () => {
    const wrapper = mount(AppFrontendHost, {
      props: { appId: 'widget-app', entry: 'frontend/index.js' },
    })
    await flushPromises()

    const containerArg = vi.mocked(useAppFrontendLoader).mock
      .calls[0]?.[0] as Ref<HTMLElement | null>
    expect(containerArg.value).toBeInstanceOf(HTMLElement)
    expect(wrapper.element.contains(containerArg.value)).toBe(true)
    expect(load).toHaveBeenCalledWith('widget-app', 'frontend/index.js')
  })

  it('renders an AmberUI error message instead of a blank container on failure', async () => {
    error.value = 'Failed to load app frontend'
    const wrapper = mount(AppFrontendHost, {
      props: { appId: 'widget-app', entry: 'frontend/index.js' },
    })
    await flushPromises()

    const message = wrapper.get('.amber-status-message--error')
    expect(message.attributes('role')).toBe('alert')
    expect(wrapper.text()).toContain('Failed to load app frontend')
  })

  it('calls unmount when the component unmounts', async () => {
    const wrapper = mount(AppFrontendHost, {
      props: { appId: 'widget-app', entry: 'frontend/index.js' },
    })
    await flushPromises()

    wrapper.unmount()

    expect(unload).toHaveBeenCalledTimes(1)
  })

  it("reads the app's path from its prop, starting at / without one", async () => {
    const wrapper = mount(AppFrontendHost, {
      props: { appId: 'notes', entry: 'frontend/index.js' },
    })
    await flushPromises()
    const navigation = vi.mocked(useAppFrontendLoader).mock.calls[0]![1]!

    expect(navigation.getPath()).toBe('/')
    await wrapper.setProps({ path: '/n/42' })
    expect(navigation.getPath()).toBe('/n/42')
  })

  it("emits the app's navigate calls for the page to route", async () => {
    const wrapper = mount(AppFrontendHost, {
      props: { appId: 'notes', entry: 'frontend/index.js' },
    })
    await flushPromises()
    const navigation = vi.mocked(useAppFrontendLoader).mock.calls[0]![1]!

    navigation.navigate('/n/42', false)
    navigation.navigate('/?q=tax', true)

    expect(wrapper.emitted('navigate')).toEqual([
      ['/n/42', false],
      ['/?q=tax', true],
    ])
  })

  it('tells the mounted app about a new path without loading it again', async () => {
    const wrapper = mount(AppFrontendHost, {
      props: { appId: 'notes', entry: 'frontend/index.js', path: '/' },
    })
    await flushPromises()

    await wrapper.setProps({ path: '/n/42' })

    expect(notifyPath).toHaveBeenCalledWith('/n/42')
    expect(load).toHaveBeenCalledTimes(1)
  })

  describe('links in the app', () => {
    const cleanups: (() => void)[] = []
    afterEach(() => cleanups.splice(0).forEach((cleanup) => cleanup()))

    /** Mounts the host and puts the given links in a shadow root, as an app does. */
    async function withLinks(html: string) {
      const wrapper = mount(AppFrontendHost, {
        props: { appId: 'notes', entry: 'frontend/index.js' },
        attachTo: document.body,
      })
      await flushPromises()
      const container = vi.mocked(useAppFrontendLoader).mock.calls[0]![0].value!
      const root = container.attachShadow({ mode: 'open' })
      root.innerHTML = html
      // Whether the click was taken before it reached the document, where the browser (here:
      // jsdom, which can't) would follow the link.
      let taken = false
      const stopNavigation = (event: Event) => {
        taken = event.defaultPrevented
        event.preventDefault()
      }
      document.addEventListener('click', stopNavigation)
      cleanups.push(() => document.removeEventListener('click', stopNavigation))
      cleanups.push(() => wrapper.unmount())
      const click = (selector: string, init: MouseEventInit = {}) => {
        root
          .querySelector(selector)!
          .dispatchEvent(
            new MouseEvent('click', { bubbles: true, composed: true, cancelable: true, ...init }),
          )
        return taken
      }
      return { wrapper, root, click }
    }

    it("moves to the app's own paths without loading the Hub again", async () => {
      const { wrapper, click } = await withLinks(`
        <a id="page" href="/apps/notes/n/42?x=1#part"><span>Page</span></a>
        <a id="start" href="/apps/notes">Start</a>
        <a id="full" href="${window.location.origin}/apps/notes/n/7">Full address</a>`)

      expect(click('#page span')).toBe(true)
      expect(click('#start')).toBe(true)
      expect(click('#full')).toBe(true)
      expect(wrapper.emitted('navigate')).toEqual([
        ['/n/42?x=1#part', false],
        ['/', false],
        ['/n/7', false],
      ])
    })

    it('leaves other links, new-tab clicks, downloads and handled clicks to the browser', async () => {
      const { wrapper, root, click } = await withLinks(`
        <a id="other-app" href="/apps/notes-old/n/1">Other app</a>
        <a id="hub" href="/settings">Settings</a>
        <a id="web" href="https://example.com/apps/notes/n/1">Web</a>
        <a id="tab" href="/apps/notes/n/1" target="_blank">New tab</a>
        <a id="file" href="/apps/notes/n/1" download>Download</a>
        <a id="handled" href="/apps/notes/n/1">Handled</a>
        <a id="nowhere">No address</a>
        <button id="button">Button</button>
        <a id="own" href="/apps/notes/n/1">Own</a>`)
      root.querySelector('#handled')!.addEventListener('click', (event) => event.preventDefault())

      for (const selector of [
        '#other-app',
        '#hub',
        '#web',
        '#tab',
        '#file',
        '#nowhere',
        '#button',
      ]) {
        expect(click(selector), selector).toBe(false)
      }
      // The app took this one itself.
      expect(click('#handled')).toBe(true)
      for (const init of [
        { ctrlKey: true },
        { metaKey: true },
        { shiftKey: true },
        { altKey: true },
        { button: 1 },
      ]) {
        expect(click('#own', init)).toBe(false)
      }
      expect(wrapper.emitted('navigate')).toBeUndefined()
    })
  })
})
