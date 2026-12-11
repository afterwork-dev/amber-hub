import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import DashboardPage from '../DashboardPage.vue'
import { useAppsStore } from '../../../stores/appsStore'
import { listApps } from '../../../services/appService'

vi.mock('../../../services/appService', () => ({ listApps: vi.fn() }))

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0))

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'dashboard', component: DashboardPage },
      { path: '/apps/:appId', name: 'app-view', component: { template: '<div />' } },
    ],
  })
}

async function mountDashboard() {
  const router = createTestRouter()
  router.push('/')
  await router.isReady()
  const wrapper = mount(DashboardPage, { global: { plugins: [router] } })
  return wrapper
}

describe('DashboardPage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.mocked(listApps).mockReset()
  })

  it('loads the apps itself and shows one tile per app linking to it', async () => {
    vi.mocked(listApps).mockResolvedValue([
      { id: 'treasury', displayName: 'Treasury', frontend: null },
      { id: 'networth', displayName: 'Networth', frontend: null },
    ])
    const wrapper = await mountDashboard()
    expect(
      wrapper.find('.amber-loading-state').exists() || wrapper.text().includes('Loading'),
    ).toBe(true)
    await flushPromises()

    expect(listApps).toHaveBeenCalledOnce()
    const links = wrapper.findAll('a.amber-card__link')
    expect(links.map((link) => link.text())).toEqual(['Treasury', 'Networth'])
    expect(links[0]!.attributes('href')).toBe('/apps/treasury')
  })

  it('does not load again when the apps are already there', async () => {
    useAppsStore().apps = [{ id: 'treasury', displayName: 'Treasury', frontend: null }]
    const wrapper = await mountDashboard()
    await flushPromises()

    expect(listApps).not.toHaveBeenCalled()
    expect(wrapper.findAll('a.amber-card__link')).toHaveLength(1)
  })

  it('shows an empty state when no apps are installed', async () => {
    vi.mocked(listApps).mockResolvedValue([])
    const wrapper = await mountDashboard()
    await flushPromises()

    expect(wrapper.text()).toContain('No apps yet')
  })

  it('shows the error when the apps fail to load', async () => {
    vi.mocked(listApps).mockRejectedValue(new Error('Network down'))
    const wrapper = await mountDashboard()
    await flushPromises()

    expect(wrapper.get('[data-testid="apps-error"]').text()).toContain('Network down')
  })
})
