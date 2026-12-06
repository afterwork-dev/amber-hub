import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import RegisterPage from '../RegisterPage.vue'

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'dashboard', component: { template: '<div />' } },
      { path: '/register', name: 'register', component: { template: '<div />' } },
      { path: '/login', name: 'login', component: { template: '<div />' } },
    ],
  })
}

function mountPage() {
  return mount(RegisterPage, { global: { plugins: [createTestRouter()] } })
}

describe('RegisterPage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renders a single card centered on the page', () => {
    const wrapper = mountPage()

    expect(wrapper.findAllComponents({ name: 'AmberCard' })).toHaveLength(1)
    expect(wrapper.classes()).toContain('amber-justify-center')
    expect(wrapper.classes()).toContain('amber-items-center')
  })

  it('shows a "Register" card title, then text fields labeled per field in order', () => {
    const wrapper = mountPage()

    expect(wrapper.find('.amber-card__title').text()).toBe('Register')

    const textFields = wrapper.findAllComponents({ name: 'AmberTextField' })
    expect(textFields.map((field) => field.props('label'))).toEqual([
      'Username',
      'Password',
      'Confirm Password',
    ])
    expect(textFields.map((field) => field.props('type'))).toEqual(['text', 'password', 'password'])
    expect(wrapper.findAll('input').map((input) => input.attributes('autocomplete'))).toEqual([
      'username',
      'new-password',
      'new-password',
    ])
  })

  it('shows the primary Register button at the end with a secondary "Log in instead" button before it', () => {
    const wrapper = mountPage()

    const buttons = wrapper.findAllComponents({ name: 'AmberButton' })
    expect(buttons).toHaveLength(2)
    expect(buttons[0]?.text()).toBe('Log in instead')
    expect(buttons[0]?.props('variant')).toBe('secondary')
    expect(buttons[1]?.text()).toContain('Register')
    expect(buttons[1]?.props('variant')).toBe('primary')
    expect(buttons[1]?.attributes('type')).toBe('submit')

    const row = buttons[1]?.element.parentElement
    expect(buttons[0]?.element.parentElement).toBe(row)
    expect(row?.classList.contains('amber-justify-end')).toBe(true)
  })
})
