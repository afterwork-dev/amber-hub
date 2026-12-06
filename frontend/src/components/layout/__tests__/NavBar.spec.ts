import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import NavBar from '../NavBar.vue'
import { useAuthStore } from '../../../stores/authStore'

const logout = vi.fn()
vi.mock('../../../composables/useLogout', () => ({
  useLogout: () => ({ logout }),
}))

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0))

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'dashboard', component: { template: '<div>Dashboard</div>' } },
      {
        path: '/settings',
        component: { template: '<router-view />' },
        children: [{ path: '', name: 'settings-api-key', component: { template: '<div />' } }],
      },
      { path: '/login', name: 'login', component: { template: '<div>Login</div>' } },
    ],
  })
}

async function mountNavBar() {
  const router = createTestRouter()
  router.push('/')
  await router.isReady()

  const wrapper = mount(NavBar, { global: { plugins: [router] }, attachTo: document.body })
  return { wrapper, router }
}

function signIn(): void {
  useAuthStore().setSession({
    username: 'alice',
    token: 'jwt-token',
    expiresIn: '15m',
    refreshToken: 'refresh-token',
    refreshExpiresIn: '7d',
  })
}

function trigger(wrapper: Awaited<ReturnType<typeof mountNavBar>>['wrapper']) {
  return wrapper.get('[aria-haspopup="menu"]')
}

async function openMenu(wrapper: Awaited<ReturnType<typeof mountNavBar>>['wrapper']) {
  await trigger(wrapper).trigger('click')
  await flushPromises()
  return wrapper.findAll('[role="menuitem"]')
}

describe('NavBar', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    logout.mockClear()
  })

  it('renders the AmberUI top bar named Amber Hub', async () => {
    signIn()

    const { wrapper } = await mountNavBar()

    expect(wrapper.find('header.amber-top-bar').exists()).toBe(true)
    expect(wrapper.get('.amber-top-bar__name').text()).toBe('Amber Hub')
  })

  it('shows the greeting for the logged-in username on the menu button, with a user icon', async () => {
    signIn()

    const { wrapper } = await mountNavBar()

    expect(trigger(wrapper).text()).toBe('Hello, alice')
    expect(trigger(wrapper).find('svg').exists()).toBe(true)
  })

  it('shrinks the menu button to its icon on phones, keeping the greeting as its name', async () => {
    signIn()

    const { wrapper } = await mountNavBar()

    expect(trigger(wrapper).classes()).toContain('amber-button--icon-only-on-phone')
    expect(trigger(wrapper).get('.amber-button__label').text()).toBe('Hello, alice')
  })

  it('opens a menu with "Settings" above "Logout" when the button is clicked', async () => {
    signIn()
    const { wrapper } = await mountNavBar()

    const items = await openMenu(wrapper)

    expect(trigger(wrapper).attributes('aria-expanded')).toBe('true')
    expect(items.map((item) => item.text())).toEqual(['Settings', 'Logout'])
  })

  it('goes to the settings page when "Settings" is chosen', async () => {
    signIn()
    const { wrapper, router } = await mountNavBar()

    const items = await openMenu(wrapper)
    await items[0]?.trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.name).toBe('settings-api-key')
    expect(trigger(wrapper).attributes('aria-expanded')).toBe('false')
  })

  it('closes the menu when clicking outside of it', async () => {
    signIn()
    const { wrapper } = await mountNavBar()
    await openMenu(wrapper)

    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await flushPromises()

    expect(trigger(wrapper).attributes('aria-expanded')).toBe('false')
  })

  it('calls logout when "Logout" is chosen', async () => {
    signIn()
    const { wrapper } = await mountNavBar()

    const items = await openMenu(wrapper)
    await items[1]?.trigger('click')

    expect(logout).toHaveBeenCalled()
  })
})
