import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AmberToast, type AmberToastProps } from '../index'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

function setVisibility(state: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state })
  document.dispatchEvent(new Event('visibilitychange'))
}

describe('AmberToast', () => {
  it('renders the message and a close button, with no icon when neutral', () => {
    const wrapper = mount(AmberToast, { slots: { default: 'Entry saved' } })
    expect(wrapper.classes()).toContain('amber-toast--neutral')
    expect(wrapper.get('.amber-toast__message').text()).toBe('Entry saved')
    expect(wrapper.find('.amber-toast__icon').exists()).toBe(false)
    expect(wrapper.get('.amber-toast__close').attributes('aria-label')).toBe('Close')
    expect(wrapper.attributes('role')).toBeUndefined()
    expect(wrapper.attributes('tabindex')).toBeUndefined()
  })

  it.each([
    ['success', undefined],
    ['info', undefined],
    ['warning', 'alert'],
    ['error', 'alert'],
  ] as const)('shows the %s icon with role %s', (variant, role) => {
    const wrapper = mount(AmberToast, { props: { variant }, slots: { default: 'x' } })
    expect(wrapper.get('.amber-toast__icon').attributes('aria-hidden')).toBe('true')
    expect(wrapper.attributes('role')).toBe(role)
  })

  it('renders the action as a small ghost button and emits action', async () => {
    const wrapper = mount(AmberToast, { props: { actionLabel: 'Undo' }, slots: { default: 'x' } })
    const action = wrapper.get('.amber-toast__action')
    expect(action.classes()).toEqual(
      expect.arrayContaining(['amber-button--ghost', 'amber-button--sm']),
    )
    await action.trigger('click')
    expect(wrapper.emitted('action')).toHaveLength(1)
  })

  it('emits close from the close button and from Escape', async () => {
    const wrapper = mount(AmberToast, { props: { closeLabel: 'Dismiss' }, slots: { default: 'x' } })
    expect(wrapper.get('.amber-toast__close').attributes('aria-label')).toBe('Dismiss')
    await wrapper.get('.amber-toast__close').trigger('click')
    await wrapper.trigger('keydown', { key: 'Escape' })
    await wrapper.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('close')).toHaveLength(2)
  })

  it.each(['neutral', 'success', 'info'] as const)('closes a %s toast after 5s', (variant) => {
    const wrapper = mount(AmberToast, { props: { variant }, slots: { default: 'x' } })
    vi.advanceTimersByTime(4999)
    expect(wrapper.emitted('close')).toBeUndefined()
    vi.advanceTimersByTime(1)
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it.each<[AmberToastProps]>([
    [{ variant: 'warning' }],
    [{ variant: 'error' }],
    [{ variant: 'success', actionLabel: 'Undo' }],
    [{ duration: false }],
  ])('stays open with %o', (props) => {
    const wrapper = mount(AmberToast, { props, slots: { default: 'x' } })
    vi.advanceTimersByTime(60_000)
    expect(wrapper.emitted('close')).toBeUndefined()
  })

  it('pauses while hovered and resumes with the time left', async () => {
    const wrapper = mount(AmberToast, { slots: { default: 'x' } })
    vi.advanceTimersByTime(3000)
    await wrapper.trigger('mouseenter')
    vi.advanceTimersByTime(10_000)
    expect(wrapper.emitted('close')).toBeUndefined()
    await wrapper.trigger('mouseleave')
    vi.advanceTimersByTime(1999)
    expect(wrapper.emitted('close')).toBeUndefined()
    vi.advanceTimersByTime(1)
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('pauses while focus is inside', async () => {
    const wrapper = mount(AmberToast, { slots: { default: 'x' }, attachTo: document.body })
    await wrapper.get('.amber-toast__close').trigger('focusin')
    vi.advanceTimersByTime(10_000)
    expect(wrapper.emitted('close')).toBeUndefined()
    await wrapper.get('.amber-toast__close').trigger('focusout', { relatedTarget: null })
    vi.advanceTimersByTime(5000)
    expect(wrapper.emitted('close')).toHaveLength(1)
    wrapper.unmount()
  })

  it('pauses while the page is hidden', async () => {
    const wrapper = mount(AmberToast, { slots: { default: 'x' } })
    setVisibility('hidden')
    await wrapper.vm.$nextTick()
    vi.advanceTimersByTime(10_000)
    expect(wrapper.emitted('close')).toBeUndefined()
    setVisibility('visible')
    await wrapper.vm.$nextTick()
    vi.advanceTimersByTime(5000)
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('stops its timer when unmounted', () => {
    const wrapper = mount(AmberToast, { slots: { default: 'x' } })
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
