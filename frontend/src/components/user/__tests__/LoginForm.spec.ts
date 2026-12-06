import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import LoginForm from '../LoginForm.vue'
import { HttpClientError } from '../../../services/httpClient'

vi.mock('../../../services/userService', () => ({
  login: vi.fn(),
}))

const push = vi.fn()
vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('vue-router')>()),
  useRouter: () => ({ push }),
}))

import { login } from '../../../services/userService'

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0))

function mountLoginForm() {
  return mount(LoginForm, { global: { stubs: { RouterLink: true } } })
}

async function fillValidForm(wrapper: ReturnType<typeof mountLoginForm>) {
  const [usernameInput, passwordInput] = wrapper.findAll('input')
  await usernameInput?.setValue('alice')
  await passwordInput?.setValue('correct-horse')
}

describe('LoginForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('submits the entered values, shows no error, and redirects to home on success', async () => {
    vi.mocked(login).mockResolvedValue({
      username: 'alice',
      token: 'jwt-token',
      expiresIn: '15m',
      refreshToken: 'refresh-token',
      refreshExpiresIn: '7d',
    })

    const wrapper = mountLoginForm()
    await fillValidForm(wrapper)
    await wrapper.find('form').trigger('submit.prevent')
    await flushPromises()
    await wrapper.vm.$nextTick()

    expect(login).toHaveBeenCalledWith('alice', 'correct-horse')
    expect(wrapper.find('[data-testid="form-error"]').exists()).toBe(false)
    expect(push).toHaveBeenCalledWith({ name: 'dashboard' })
  })

  it('shows the Login button as busy and ignores further clicks while the submission is in flight', async () => {
    vi.mocked(login).mockReturnValue(new Promise(() => {}))

    const wrapper = mount(LoginForm, {
      global: { stubs: { RouterLink: true } },
      attachTo: document.body,
    })
    await fillValidForm(wrapper)
    const button = wrapper.find('button[type="submit"]')
    ;(button.element as HTMLButtonElement).click()
    await wrapper.vm.$nextTick()

    expect(button.attributes('aria-busy')).toBe('true')
    ;(button.element as HTMLButtonElement).click()
    await wrapper.vm.$nextTick()
    expect(login).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('blocks submission and shows inline errors when required fields are empty', async () => {
    const wrapper = mountLoginForm()
    await wrapper.find('form').trigger('submit.prevent')
    await wrapper.vm.$nextTick()

    expect(login).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Username is required')
    expect(wrapper.text()).toContain('Password is required')
  })

  it('renders a generic message for invalid credentials without attributing it to a field', async () => {
    vi.mocked(login).mockRejectedValue(
      new HttpClientError('Invalid username or password', 'INVALID_CREDENTIALS'),
    )

    const wrapper = mountLoginForm()
    await fillValidForm(wrapper)
    await wrapper.find('form').trigger('submit.prevent')
    await flushPromises()
    await wrapper.vm.$nextTick()

    const formError = wrapper.find('[data-testid="form-error"]')
    expect(formError.exists()).toBe(true)
    expect(formError.attributes('role')).toBe('alert')
    expect(wrapper.text()).toContain('Invalid username or password')

    const [usernameInput, passwordInput] = wrapper.findAll('input')
    expect((usernameInput?.element as HTMLInputElement).value).toBe('alice')
    expect((passwordInput?.element as HTMLInputElement).value).toBe('correct-horse')
    expect(push).not.toHaveBeenCalled()
  })
})
