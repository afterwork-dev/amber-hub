import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { AmberToastHost, useToast } from '../index'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

function mountHost() {
  let toaster!: ReturnType<typeof useToast>
  const Child = defineComponent({
    setup() {
      toaster = useToast()
      return () => h('p', 'child')
    },
  })
  const wrapper = mount(AmberToastHost, { slots: { default: () => h(Child) } })
  return { wrapper, toaster }
}

const messages = (wrapper: ReturnType<typeof mountHost>['wrapper']) =>
  wrapper.findAll('.amber-toast:not(.amber-toast-leave-active)').map((toast) => toast.text())

describe('AmberToastHost and useToast', () => {
  it('renders one polite live region next to its content', () => {
    const { wrapper } = mountHost()
    expect(wrapper.text()).toContain('child')
    const region = wrapper.get('.amber-toast-region')
    expect(region.attributes('aria-live')).toBe('polite')
    expect(region.attributes('role')).toBe('region')
    expect(region.attributes('aria-label')).toBe('Notifications')
  })

  it('shows toasts newest last and closes the oldest beyond three', async () => {
    const { wrapper, toaster } = mountHost()
    for (const message of ['one', 'two', 'three']) toaster.show({ message, variant: 'error' })
    await nextTick()
    expect(messages(wrapper)).toEqual(['one', 'two', 'three'])
    toaster.show({ message: 'four', variant: 'error' })
    await nextTick()
    expect(messages(wrapper)).toEqual(['two', 'three', 'four'])
  })

  it('dismisses by id, from the close button, and after the timeout', async () => {
    const { wrapper, toaster } = mountHost()
    const first = toaster.show({ message: 'first', variant: 'warning' })
    toaster.show({ message: 'second', variant: 'warning' })
    toaster.show({ message: 'third' })
    await nextTick()
    toaster.dismiss(first)
    toaster.dismiss(999)
    await nextTick()
    expect(messages(wrapper)).toEqual(['second', 'third'])
    await wrapper.findAll('.amber-toast__close')[0]?.trigger('click')
    expect(messages(wrapper)).toEqual(['third'])
    vi.advanceTimersByTime(5000)
    await nextTick()
    expect(messages(wrapper)).toEqual([])
  })

  it('runs the action and closes the toast', async () => {
    const { wrapper, toaster } = mountHost()
    const onClick = vi.fn()
    toaster.show({ message: 'Entry deleted', action: { label: 'Undo', onClick } })
    await nextTick()
    await wrapper.get('.amber-toast__action').trigger('click')
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(messages(wrapper)).toEqual([])
  })

  it('passes variant and close label through', async () => {
    const { wrapper, toaster } = mountHost()
    toaster.show({ message: 'Failed', variant: 'error', closeLabel: 'Dismiss' })
    await nextTick()
    const toast = wrapper.get('.amber-toast')
    expect(toast.attributes('role')).toBe('alert')
    expect(toast.get('.amber-toast__close').attributes('aria-label')).toBe('Dismiss')
  })

  it('throws without a host', () => {
    const Lonely = defineComponent({
      setup() {
        useToast()
        return () => null
      },
    })
    expect(() => mount(Lonely)).toThrow('useToast() needs an <AmberToastHost> above this component')
  })
})
