import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory, RouterView } from 'vue-router'
import { h } from 'vue'
import { AmberToastHost } from '@amber-hub/ui'
import SettingsPage from '../SettingsPage.vue'
import ApiKeyPage from '../ApiKeyPage.vue'

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'dashboard', component: { template: '<div>Dashboard</div>' } },
      {
        path: '/settings',
        component: SettingsPage,
        children: [{ path: '', name: 'settings-api-key', component: ApiKeyPage }],
      },
    ],
  })
}

async function mountSettingsPage() {
  const router = createTestRouter()
  router.push('/settings')
  await router.isReady()

  // As in App.vue: the API key page shows toasts, so it needs a toast host above it.
  return mount(
    { render: () => h(AmberToastHost, null, { default: () => h(RouterView) }) },
    { global: { plugins: [router] }, attachTo: document.body },
  )
}

describe('SettingsPage', () => {
  it('lays out the settings bar in an AmberUI app shell', async () => {
    const wrapper = await mountSettingsPage()

    expect(wrapper.find('.amber-app-shell').exists()).toBe(true)
    expect(wrapper.get('.amber-top-bar__name').text()).toBe('Settings')
    wrapper.unmount()
  })

  it('opens the settings drawer from the menu button on a narrow screen', async () => {
    // jsdom has no layout, so the shell measures 0px wide and is in narrow mode.
    const wrapper = await mountSettingsPage()
    expect(wrapper.find('.amber-nav-drawer').exists()).toBe(false)

    await wrapper.get('[aria-label="Open navigation"]').trigger('click')

    expect(wrapper.get('.amber-nav-drawer').text()).toContain('API Keys')
    wrapper.unmount()
  })

  it('renders the selected settings section in the content area', async () => {
    const wrapper = await mountSettingsPage()

    expect(wrapper.get('main.amber-app-shell__content').text()).toContain('API Keys')
    wrapper.unmount()
  })
})
