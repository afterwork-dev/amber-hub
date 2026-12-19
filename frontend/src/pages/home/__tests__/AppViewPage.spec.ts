import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import AppViewPage from '../AppViewPage.vue'
import { useAppsStore } from '../../../stores/appsStore'

vi.mock('../../../components/apps/AppFrontendHost.vue', () => ({
  default: {
    name: 'AppFrontendHost',
    props: ['appId', 'entry', 'path'],
    emits: ['navigate'],
    template: '<div data-testid="app-frontend-host" />',
  },
}))

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'dashboard', component: { template: '<div>Dashboard</div>' } },
      {
        path: '/apps/:appId/:appPath(.*)?',
        name: 'app-view',
        component: AppViewPage,
        props: (route) => ({ appId: String(route.params.appId) }),
      },
    ],
  })
}

describe('AppViewPage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it("renders the app's display name when appId matches an installed app", async () => {
    const router = createTestRouter()
    useAppsStore().apps = [{ id: 'sample-app', displayName: 'Sample App', frontend: null }]
    router.push('/apps/sample-app')
    await router.isReady()

    const wrapper = mount(AppViewPage, {
      props: { appId: 'sample-app' },
      global: { plugins: [router] },
    })

    expect(wrapper.text()).toContain('Sample App')
  })

  it('redirects to the dashboard when appId does not match any installed app', async () => {
    const router = createTestRouter()
    useAppsStore().apps = [{ id: 'sample-app', displayName: 'Sample App', frontend: null }]
    router.push('/apps/unknown-app')
    await router.isReady()

    mount(AppViewPage, {
      props: { appId: 'unknown-app' },
      global: { plugins: [router] },
    })
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(router.currentRoute.value.name).toBe('dashboard')
  })

  it('loads the apps store on mount when the apps list is empty, then redirects if the app is still missing', async () => {
    const router = createTestRouter()
    router.push('/apps/sample-app')
    await router.isReady()
    const appsStore = useAppsStore()
    appsStore.load = vi.fn().mockImplementation(async () => {
      appsStore.apps = [{ id: 'other-app', displayName: 'Other App', frontend: null }]
    })

    mount(AppViewPage, {
      props: { appId: 'sample-app' },
      global: { plugins: [router] },
    })
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(appsStore.load).toHaveBeenCalledTimes(1)
    expect(router.currentRoute.value.name).toBe('dashboard')
  })

  it('renders AppFrontendHost with the appId/entry when the selected app declares a frontend', async () => {
    const router = createTestRouter()
    useAppsStore().apps = [
      { id: 'widget-app', displayName: 'Widget App', frontend: { entry: 'frontend/index.js' } },
    ]
    router.push('/apps/widget-app')
    await router.isReady()

    const wrapper = mount(AppViewPage, {
      props: { appId: 'widget-app' },
      global: { plugins: [router] },
    })

    const host = wrapper.findComponent({ name: 'AppFrontendHost' })
    expect(host.exists()).toBe(true)
    expect(host.props('appId')).toBe('widget-app')
    expect(host.props('entry')).toBe('frontend/index.js')
  })

  it('keeps rendering the existing default heading view when frontend is null (regression)', async () => {
    const router = createTestRouter()
    useAppsStore().apps = [{ id: 'sample-app', displayName: 'Sample App', frontend: null }]
    router.push('/apps/sample-app')
    await router.isReady()

    const wrapper = mount(AppViewPage, {
      props: { appId: 'sample-app' },
      global: { plugins: [router] },
    })

    expect(wrapper.text()).toContain('Sample App')
    expect(wrapper.findComponent({ name: 'AppFrontendHost' }).exists()).toBe(false)
  })

  describe('app paths', () => {
    async function mountAt(url: string) {
      const router = createTestRouter()
      useAppsStore().apps = [
        { id: 'notes', displayName: 'Notes', frontend: { entry: 'frontend/index.js' } },
      ]
      router.push(url)
      await router.isReady()
      const wrapper = mount(AppViewPage, {
        props: { appId: 'notes' },
        global: { plugins: [router] },
      })
      return { router, wrapper, host: () => wrapper.findComponent({ name: 'AppFrontendHost' }) }
    }

    it("passes the app's own part of the address to the host", async () => {
      const { router, host } = await mountAt('/apps/notes/n/42?edit=1')
      expect(host().props('path')).toBe('/n/42?edit=1')

      await router.push('/apps/notes')
      expect(host().props('path')).toBe('/')
    })

    it("routes the app's navigate to its own address, pushing or replacing", async () => {
      const { router, host } = await mountAt('/apps/notes')

      host().vm.$emit('navigate', '/n/42', false)
      await new Promise((resolve) => setTimeout(resolve, 0))
      expect(router.currentRoute.value.fullPath).toBe('/apps/notes/n/42')

      host().vm.$emit('navigate', '/n/43', true)
      await new Promise((resolve) => setTimeout(resolve, 0))
      expect(router.currentRoute.value.fullPath).toBe('/apps/notes/n/43')

      router.back()
      await new Promise((resolve) => setTimeout(resolve, 10))
      expect(router.currentRoute.value.fullPath).toBe('/apps/notes')
    })
  })
})
