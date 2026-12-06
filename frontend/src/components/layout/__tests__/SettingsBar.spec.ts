import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import SettingsBar from '../SettingsBar.vue'

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'dashboard', component: { template: '<div>Dashboard</div>' } },
      { path: '/settings', name: 'settings-api-key', component: { template: '<div />' } },
    ],
  })
}

async function mountSettingsBar() {
  const router = createTestRouter()
  router.push('/settings')
  await router.isReady()

  return mount(SettingsBar, { global: { plugins: [router] } })
}

describe('SettingsBar', () => {
  it('renders a top bar titled "Settings"', async () => {
    const wrapper = await mountSettingsBar()

    expect(wrapper.get('header.amber-top-bar').exists()).toBe(true)
    expect(wrapper.get('.amber-top-bar__name').text()).toBe('Settings')
  })

  it('renders a back link pointing at the home page', async () => {
    const wrapper = await mountSettingsBar()

    const back = wrapper.get('[aria-label="Back"]')
    expect(back.element.tagName).toBe('A')
    expect(back.attributes('href')).toBe('/')
  })

  it('does not render the user menu', async () => {
    const wrapper = await mountSettingsBar()

    expect(wrapper.text()).not.toContain('Hello,')
    expect(wrapper.find('.amber-top-bar__end').exists()).toBe(false)
  })
})
