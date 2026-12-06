import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import SettingsDrawer from '../SettingsDrawer.vue'

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'dashboard', component: { template: '<div>Dashboard</div>' } },
      { path: '/settings', name: 'settings-api-key', component: { template: '<div />' } },
    ],
  })
}

async function mountSettingsDrawer(path = '/settings') {
  const router = createTestRouter()
  router.push(path)
  await router.isReady()

  return mount(SettingsDrawer, { global: { plugins: [router] } })
}

describe('SettingsDrawer', () => {
  it('renders a navigation drawer labelled Settings', async () => {
    const wrapper = await mountSettingsDrawer()

    const nav = wrapper.get('nav.amber-nav-drawer')
    expect(nav.attributes('aria-label')).toBe('Settings')
  })

  it('has no header and no section label, since the top bar already says Settings', async () => {
    const wrapper = await mountSettingsDrawer()

    expect(wrapper.find('.amber-nav-drawer__header').exists()).toBe(false)
    expect(wrapper.find('.amber-nav-section').exists()).toBe(false)
    expect(wrapper.text()).toBe('API Keys')
  })

  it('lists exactly one entry, "API Keys", linking to the settings page', async () => {
    const wrapper = await mountSettingsDrawer()

    const items = wrapper.findAll('.amber-nav-item')
    expect(items).toHaveLength(1)
    expect(items[0]?.text()).toBe('API Keys')
    expect(items[0]?.attributes('href')).toBe('/settings')
  })

  it('shows "API Keys" as selected while the settings page is displayed', async () => {
    const item = (await mountSettingsDrawer()).get('.amber-nav-item')

    expect(item.classes()).toContain('amber-nav-item--active')
    expect(item.attributes('aria-current')).toBe('page')
  })

  it('does not mark "API Keys" as selected on another page', async () => {
    const item = (await mountSettingsDrawer('/')).get('.amber-nav-item')

    expect(item.classes()).not.toContain('amber-nav-item--active')
  })
})
