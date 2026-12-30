import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import HomeDrawer from '../HomeDrawer.vue'
import { useAppsStore } from '../../../stores/appsStore'

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0))

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/',
        component: { template: '<router-view />' },
        children: [
          { path: '', name: 'dashboard', component: { template: '<div>Dashboard</div>' } },
          { path: 'apps/:appId', name: 'app-view', component: { template: '<div>App</div>' } },
        ],
      },
    ],
  })
}

async function mountHomeDrawer(path = '/') {
  const router = createTestRouter()
  router.push(path)
  await router.isReady()
  const wrapper = mount(HomeDrawer, { global: { plugins: [router] } })
  return { wrapper, router }
}

function item(wrapper: Awaited<ReturnType<typeof mountHomeDrawer>>['wrapper'], text: string) {
  return wrapper.findAll('.amber-nav-item').find((link) => link.text() === text)
}

describe('HomeDrawer', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renders an AmberUI navigation drawer without a header, since the top bar names the Hub', async () => {
    const { wrapper } = await mountHomeDrawer()

    expect(wrapper.find('nav.amber-nav-drawer').exists()).toBe(true)
    expect(wrapper.find('.amber-nav-drawer__header').exists()).toBe(false)
  })

  it('renders "Dashboard" first, then an "Apps" section with one item per installed app', async () => {
    useAppsStore().apps = [
      { id: 'sample-app', displayName: 'Sample App', frontend: null },
      { id: 'todo-list', displayName: 'To-Do List', frontend: null },
    ]

    const { wrapper } = await mountHomeDrawer()

    expect(wrapper.findAll('.amber-nav-item').map((link) => link.text())).toEqual([
      'Dashboard',
      'Sample App',
      'To-Do List',
    ])
    const section = wrapper.get('.amber-nav-section')
    expect(section.get('.amber-nav-section__label').text()).toBe('Apps')
    expect(section.findAll('.amber-nav-item')).toHaveLength(2)
  })

  it('groups apps under the sections they name, and puts the rest under "Apps" at the end', async () => {
    useAppsStore().apps = [
      { id: 'sample-app', displayName: 'Sample App', frontend: null },
      { id: 'notes', displayName: 'Notes', section: 'Learning', frontend: null },
      { id: 'networth', displayName: 'Net Worth', section: 'Finance', frontend: null },
      { id: 'treasury', displayName: 'Treasury', section: 'Finance', frontend: null },
    ]

    const { wrapper } = await mountHomeDrawer()

    const sections = wrapper.findAll('.amber-nav-section').map((section) => ({
      label: section.get('.amber-nav-section__label').text(),
      items: section.findAll('.amber-nav-item').map((link) => link.text()),
    }))
    expect(sections).toEqual([
      { label: 'Finance', items: ['Net Worth', 'Treasury'] },
      { label: 'Learning', items: ['Notes'] },
      { label: 'Apps', items: ['Sample App'] },
    ])
  })

  it('leaves out the "Apps" section when no apps are installed', async () => {
    useAppsStore().load = vi.fn()

    const { wrapper } = await mountHomeDrawer()

    expect(wrapper.find('.amber-nav-section').exists()).toBe(false)
  })

  it('links "Dashboard" to the dashboard route', async () => {
    const { wrapper } = await mountHomeDrawer()

    expect(item(wrapper, 'Dashboard')?.attributes('href')).toBe('/')
  })

  it('links each app item to its app-view route', async () => {
    useAppsStore().apps = [{ id: 'sample-app', displayName: 'Sample App', frontend: null }]

    const { wrapper } = await mountHomeDrawer()

    expect(item(wrapper, 'Sample App')?.attributes('href')).toBe('/apps/sample-app')
  })

  it('loads the apps store on mount when the apps list is empty', async () => {
    const appsStore = useAppsStore()
    appsStore.load = vi.fn()

    await mountHomeDrawer()

    expect(appsStore.load).toHaveBeenCalledTimes(1)
  })

  it('navigates back to the dashboard when "Dashboard" is clicked from an app', async () => {
    useAppsStore().apps = [{ id: 'sample-app', displayName: 'Sample App', frontend: null }]
    const { wrapper, router } = await mountHomeDrawer('/apps/sample-app')

    await item(wrapper, 'Dashboard')?.trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.name).toBe('dashboard')
  })

  it('highlights only the app item, not "Dashboard", while viewing an app', async () => {
    useAppsStore().apps = [
      { id: 'sample-app', displayName: 'Sample App', frontend: null },
      { id: 'todo-list', displayName: 'To-Do List', frontend: null },
    ]

    const { wrapper } = await mountHomeDrawer('/apps/sample-app')

    expect(item(wrapper, 'Dashboard')?.classes()).not.toContain('amber-nav-item--active')
    expect(item(wrapper, 'To-Do List')?.classes()).not.toContain('amber-nav-item--active')
    expect(item(wrapper, 'Sample App')?.classes()).toContain('amber-nav-item--active')
    expect(item(wrapper, 'Sample App')?.attributes('aria-current')).toBe('page')
  })

  it('highlights "Dashboard" while on the dashboard route', async () => {
    useAppsStore().apps = [{ id: 'sample-app', displayName: 'Sample App', frontend: null }]

    const { wrapper } = await mountHomeDrawer()

    expect(item(wrapper, 'Dashboard')?.classes()).toContain('amber-nav-item--active')
    expect(item(wrapper, 'Sample App')?.classes()).not.toContain('amber-nav-item--active')
  })
})
