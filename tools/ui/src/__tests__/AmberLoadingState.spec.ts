import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AmberLoadingState } from '../index'

describe('AmberLoadingState', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('is a busy status region', () => {
    const wrapper = mount(AmberLoadingState)
    expect(wrapper.attributes('role')).toBe('status')
    expect(wrapper.attributes('aria-live')).toBe('polite')
    expect(wrapper.attributes('aria-busy')).toBe('true')
  })

  it('shows "Loading…" by default, or a custom label', () => {
    expect(mount(AmberLoadingState).get('.amber-loading-state__label').text()).toBe('Loading…')
    const custom = mount(AmberLoadingState, { props: { label: 'Loading Treasury…' } })
    expect(custom.get('.amber-loading-state__label').text()).toBe('Loading Treasury…')
  })

  it('has a 32px spinner without its own delay, hidden from assistive tech', () => {
    const spinner = mount(AmberLoadingState).get('.amber-spinner')
    expect(spinner.classes()).toContain('amber-spinner--32')
    expect(spinner.classes()).not.toContain('amber-spinner--pending')
    expect(spinner.attributes('aria-hidden')).toBe('true')
  })

  it('stays pending for 300ms', async () => {
    const wrapper = mount(AmberLoadingState)
    expect(wrapper.classes()).toContain('amber-loading-state--pending')
    vi.advanceTimersByTime(299)
    expect(wrapper.classes()).toContain('amber-loading-state--pending')
    vi.advanceTimersByTime(1)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).not.toContain('amber-loading-state--pending')
  })
})
