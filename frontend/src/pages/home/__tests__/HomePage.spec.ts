import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory, RouterView } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import HomePage from '../HomePage.vue'
import DashboardPage from '../DashboardPage.vue'

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0))

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/',
        component: HomePage,
        children: [{ path: '', name: 'dashboard', component: DashboardPage }],
      },
    ],
  })
}

describe('HomePage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  async function mountHomePage() {
    const router = createTestRouter()
    router.push('/')
    await router.isReady()
    const wrapper = mount(RouterView, { global: { plugins: [router] }, attachTo: document.body })
    await flushPromises()
    return wrapper
  }

  it('renders the AmberUI app shell with the top bar and the dashboard by default', async () => {
    const wrapper = await mountHomePage()

    const shell = wrapper.get('.amber-app-shell')
    expect(shell.classes()).toContain('amber-grow')
    expect(shell.get('.amber-top-bar__name').text()).toBe('Amber Hub')
    expect(shell.find('main.amber-app-shell__content').findComponent(DashboardPage).exists()).toBe(
      true,
    )
    wrapper.unmount()
  })

  it('opens the drawer from the menu button on a narrow screen', async () => {
    // jsdom has no layout, so the shell measures 0px wide and is in narrow mode.
    const wrapper = await mountHomePage()
    expect(wrapper.find('.amber-nav-drawer').exists()).toBe(false)

    await wrapper.get('[aria-label="Open navigation"]').trigger('click')

    expect(wrapper.get('.amber-nav-drawer').text()).toContain('Dashboard')
    wrapper.unmount()
  })
})
