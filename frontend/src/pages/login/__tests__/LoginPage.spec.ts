import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import LoginPage from '../LoginPage.vue'

const stub = { render: () => null }

function mountLoginPage() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'dashboard', component: stub },
      { path: '/login', name: 'login', component: stub },
      { path: '/register', name: 'register', component: stub },
    ],
  })
  return mount(LoginPage, { global: { plugins: [router] } })
}

describe('LoginPage', () => {
  it('renders a single card centered on the page', () => {
    const wrapper = mountLoginPage()

    expect(wrapper.findAll('.amber-card')).toHaveLength(1)
    expect(wrapper.classes()).toContain('amber-justify-center')
    expect(wrapper.classes()).toContain('amber-items-center')
  })

  it('shows a "Login" card title, then inputs labeled per field in order', () => {
    const wrapper = mountLoginPage()

    expect(wrapper.find('.amber-card__title').text()).toBe('Login')

    const labels = wrapper.findAll('.amber-text-field label')
    expect(labels.map((label) => label.text())).toEqual(['Username', 'Password'])
  })

  it('shows the Login button bottom-right of the card with a secondary "Create an account" button to its left', () => {
    const wrapper = mountLoginPage()

    const buttons = wrapper.findAll('.amber-button')
    expect(buttons).toHaveLength(2)
    expect(buttons[0]?.text()).toBe('Create an account')
    expect(buttons[0]?.classes()).toContain('amber-button--secondary')
    expect(buttons[1]?.text()).toContain('Login')
    expect(buttons[1]?.classes()).toContain('amber-button--primary')

    const buttonWrapper = buttons[1]?.element.closest('.amber-flex')
    expect(buttons[0]?.element.closest('.amber-flex')).toBe(buttonWrapper)
    expect(buttonWrapper?.classList.contains('amber-justify-end')).toBe(true)
  })
})
