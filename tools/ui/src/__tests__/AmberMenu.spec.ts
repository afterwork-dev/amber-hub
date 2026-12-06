import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { AmberMenu, AmberMenuGroup, AmberMenuItem, AmberMenuSeparator } from '../index'

const showPopover = vi.fn()
const hidePopover = vi.fn()

beforeEach(() => {
  showPopover.mockClear()
  hidePopover.mockClear()
  HTMLElement.prototype.showPopover = showPopover
  HTMLElement.prototype.hidePopover = hidePopover
})

let wrapper: VueWrapper | undefined
afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
})

const onRename = vi.fn()
const onDelete = vi.fn()

function mountMenu(options: { checked?: boolean; sort?: string } = {}) {
  const checked = ref(options.checked ?? false)
  const sort = ref(options.sort ?? 'name')
  const Harness = defineComponent({
    setup() {
      return () => [
        h('button', { id: 'before' }, 'Before'),
        h(AmberMenu, null, {
          trigger: ({ props }: { props: Record<string, unknown> }) =>
            h('button', { ...props, class: 'trigger' }, 'Actions'),
          default: () => [
            h(AmberMenuItem, { caption: '⌘R', onSelect: onRename }, () => 'Rename'),
            h(AmberMenuItem, { disabled: true }, () => 'Duplicate'),
            h(AmberMenuItem, null, () => 'Download'),
            h(AmberMenuSeparator),
            h(
              AmberMenuItem,
              {
                type: 'checkbox',
                checked: checked.value,
                'onUpdate:checked': (value: boolean) => (checked.value = value),
              },
              () => 'Show archived',
            ),
            h(AmberMenuGroup, { label: 'Sort by' }, () =>
              ['name', 'date'].map((value) =>
                h(
                  AmberMenuItem,
                  {
                    type: 'radio',
                    checked: sort.value === value,
                    'onUpdate:checked': () => (sort.value = value),
                  },
                  () => (value === 'name' ? 'Name' : 'Date'),
                ),
              ),
            ),
            h(AmberMenuItem, { destructive: true, onSelect: onDelete }, () => 'Delete'),
          ],
        }),
        h('button', { id: 'after' }, 'After'),
      ]
    },
  })
  wrapper = mount(Harness, { attachTo: document.body })
  return { wrapper, checked, sort }
}

const flush = async () => {
  await nextTick()
  await nextTick()
}

function key(element: Element, key: string) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  element.dispatchEvent(event)
  return event
}

// A pointer click has detail 1; one from Enter or Space has detail 0.
async function pointerClick(element: Element) {
  element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }))
  await nextTick()
}

const active = () => document.activeElement as HTMLElement
const activeText = () => active().querySelector('.amber-menu__item-label')?.textContent

describe('AmberMenu', () => {
  it('wires the trigger and panel for assistive technology', async () => {
    const { wrapper } = mountMenu()
    const trigger = wrapper.get('.trigger')
    const panel = wrapper.get('.amber-menu__panel')
    expect(panel.attributes('role')).toBe('menu')
    expect(panel.attributes('popover')).toBe('manual')
    expect(panel.attributes('aria-labelledby')).toBe(trigger.attributes('id'))
    expect(trigger.attributes('aria-haspopup')).toBe('menu')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(trigger.attributes('aria-controls')).toBeUndefined()

    await pointerClick(trigger.element)
    await flush()
    expect(showPopover).toHaveBeenCalledTimes(1)
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(trigger.attributes('aria-controls')).toBe(panel.attributes('id'))
  })

  it('renders item roles, states, the caption and the check', () => {
    const { wrapper } = mountMenu({ checked: true })
    const items = wrapper.findAll('.amber-menu__item')
    expect(items.map((item) => item.attributes('role'))).toEqual([
      'menuitem',
      'menuitem',
      'menuitem',
      'menuitemcheckbox',
      'menuitemradio',
      'menuitemradio',
      'menuitem',
    ])
    expect(items[0]?.get('.amber-menu__item-caption').text()).toBe('⌘R')
    expect(items[1]?.attributes('aria-disabled')).toBe('true')
    expect(items[1]?.classes()).toContain('amber-menu__item--disabled')
    expect(items[3]?.attributes('aria-checked')).toBe('true')
    expect(items[3]?.find('.amber-menu__item-check').exists()).toBe(true)
    expect(items[4]?.attributes('aria-checked')).toBe('true')
    expect(items[5]?.attributes('aria-checked')).toBe('false')
    expect(items[5]?.find('.amber-menu__item-check').exists()).toBe(false)
    expect(items[6]?.classes()).toContain('amber-menu__item--destructive')
    expect(items.every((item) => item.attributes('tabindex') === '-1')).toBe(true)
    expect(wrapper.get('.amber-menu__separator').attributes('role')).toBe('separator')
    const group = wrapper.get('.amber-menu__group')
    expect(group.attributes('role')).toBe('group')
    expect(group.attributes('aria-labelledby')).toBe(
      group.get('.amber-menu__label').attributes('id'),
    )
  })

  it('opens from a pointer click with nothing highlighted', async () => {
    const { wrapper } = mountMenu()
    await pointerClick(wrapper.get('.trigger').element)
    await flush()
    expect(active()).toBe(wrapper.get('.amber-menu__panel').element)
  })

  it.each([
    ['Enter or Space (a click with detail 0)', 'click', 'Rename'],
    ['ArrowDown', 'ArrowDown', 'Rename'],
    ['ArrowUp', 'ArrowUp', 'Delete'],
  ])('opens from %s and highlights the right item', async (_name, how, expected) => {
    const { wrapper } = mountMenu()
    const trigger = wrapper.get('.trigger').element as HTMLElement
    trigger.focus()
    if (how === 'click') trigger.click()
    else key(trigger, how)
    await flush()
    expect(activeText()).toBe(expected)
  })

  it('moves with the arrows, skips disabled items, wraps, and jumps with Home and End', async () => {
    const { wrapper } = mountMenu()
    key(wrapper.get('.trigger').element, 'ArrowDown')
    await flush()
    expect(activeText()).toBe('Rename')
    key(active(), 'ArrowDown')
    expect(activeText()).toBe('Download')
    key(active(), 'ArrowUp')
    expect(activeText()).toBe('Rename')
    key(active(), 'ArrowUp')
    expect(activeText()).toBe('Delete')
    key(active(), 'ArrowDown')
    expect(activeText()).toBe('Rename')
    key(active(), 'End')
    expect(activeText()).toBe('Delete')
    key(active(), 'Home')
    expect(activeText()).toBe('Rename')
  })

  it('jumps to the next item starting with a typed letter', async () => {
    const { wrapper } = mountMenu()
    key(wrapper.get('.trigger').element, 'ArrowDown')
    await flush()
    key(active(), 'd')
    expect(activeText()).toBe('Download')
    key(active(), 'D')
    expect(activeText()).toBe('Date')
    key(active(), 'd')
    expect(activeText()).toBe('Delete')
    key(active(), 'd')
    expect(activeText()).toBe('Download')
    key(active(), 'x')
    expect(activeText()).toBe('Download')
  })

  it.each(['Enter', ' '])(
    'activates the highlighted item with %j, closes and returns focus',
    async (activation) => {
      onRename.mockClear()
      const { wrapper } = mountMenu()
      const trigger = wrapper.get('.trigger')
      key(trigger.element, 'ArrowDown')
      await flush()
      const event = key(active(), activation)
      expect(event.defaultPrevented).toBe(true)
      await flush()
      expect(onRename).toHaveBeenCalledTimes(1)
      expect(hidePopover).toHaveBeenCalledTimes(1)
      expect(trigger.attributes('aria-expanded')).toBe('false')
      expect(active()).toBe(trigger.element)
    },
  )

  it('does nothing when a disabled item is clicked', async () => {
    const { wrapper } = mountMenu()
    await pointerClick(wrapper.get('.trigger').element)
    await flush()
    await wrapper.findAll('.amber-menu__item')[1]?.trigger('click')
    await flush()
    expect(hidePopover).not.toHaveBeenCalled()
    expect(wrapper.get('.trigger').attributes('aria-expanded')).toBe('true')
  })

  it('toggles a checkbox item and selects a radio item', async () => {
    const { wrapper, checked, sort } = mountMenu()
    const items = () => wrapper.findAll('.amber-menu__item')
    await items()[3]?.trigger('click')
    expect(checked.value).toBe(true)
    await items()[3]?.trigger('click')
    expect(checked.value).toBe(false)
    await items()[5]?.trigger('click')
    expect(sort.value).toBe('date')
  })

  it('closes on Escape, returns focus and keeps the event from reaching a dialog', async () => {
    const { wrapper } = mountMenu()
    const trigger = wrapper.get('.trigger')
    key(trigger.element, 'ArrowDown')
    await flush()
    const outer = vi.fn()
    document.body.addEventListener('keydown', outer)
    const event = key(active(), 'Escape')
    await flush()
    document.body.removeEventListener('keydown', outer)
    expect(event.defaultPrevented).toBe(true)
    expect(outer).not.toHaveBeenCalled()
    expect(hidePopover).toHaveBeenCalledTimes(1)
    expect(active()).toBe(trigger.element)
  })

  it('closes on Tab from the trigger without stopping the Tab', async () => {
    const { wrapper } = mountMenu()
    const trigger = wrapper.get('.trigger')
    key(trigger.element, 'ArrowDown')
    await flush()
    const event = key(active(), 'Tab')
    expect(event.defaultPrevented).toBe(false)
    expect(active()).toBe(trigger.element)
    await flush()
    expect(hidePopover).toHaveBeenCalledTimes(1)
  })

  it('closes on a click outside, but not on one inside', async () => {
    const { wrapper } = mountMenu()
    await pointerClick(wrapper.get('.trigger').element)
    await flush()
    wrapper
      .get('.amber-menu__separator')
      .element.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }))
    await flush()
    expect(hidePopover).not.toHaveBeenCalled()
    wrapper
      .get('#after')
      .element.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }))
    await flush()
    expect(hidePopover).toHaveBeenCalledTimes(1)
    expect(wrapper.get('.trigger').attributes('aria-expanded')).toBe('false')
  })

  it('closes when the trigger is clicked again', async () => {
    const { wrapper } = mountMenu()
    const trigger = wrapper.get('.trigger')
    await pointerClick(trigger.element)
    await flush()
    await pointerClick(trigger.element)
    await flush()
    expect(hidePopover).toHaveBeenCalledTimes(1)
    expect(trigger.attributes('aria-expanded')).toBe('false')
  })

  it('highlights the item under the pointer, and nothing over a disabled item', async () => {
    const { wrapper } = mountMenu()
    await pointerClick(wrapper.get('.trigger').element)
    await flush()
    const items = wrapper.findAll('.amber-menu__item')
    await items[2]?.trigger('pointermove')
    expect(activeText()).toBe('Download')
    await items[1]?.trigger('pointermove')
    expect(active()).toBe(wrapper.get('.amber-menu__panel').element)
  })

  it('supports v-model for the open state', async () => {
    const open = ref(true)
    wrapper = mount(AmberMenu, {
      attachTo: document.body,
      props: { modelValue: open.value, 'onUpdate:modelValue': (v: boolean) => (open.value = v) },
      slots: {
        trigger: `<template #trigger="{ props }"><button class="trigger" v-bind="props">Menu</button></template>`,
        default: () => h(AmberMenuItem, null, () => 'One'),
      },
    })
    await flush()
    expect(showPopover).toHaveBeenCalledTimes(1)
    await wrapper.get('.amber-menu__item').trigger('click')
    expect(open.value).toBe(false)
  })

  it('hides the popover when unmounted while open', async () => {
    const { wrapper } = mountMenu()
    await pointerClick(wrapper.get('.trigger').element)
    await flush()
    wrapper.unmount()
    expect(hidePopover).toHaveBeenCalledTimes(1)
  })
})

describe('AmberMenuItem outside a menu', () => {
  it('still emits select', async () => {
    const item = mount(AmberMenuItem, { slots: { default: 'Alone' } })
    await item.trigger('click')
    expect(item.emitted('select')).toHaveLength(1)
  })
})
