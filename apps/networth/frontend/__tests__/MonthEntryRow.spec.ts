import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import MonthEntryRow from '../MonthEntryRow.vue'

function mountRow(props: Record<string, unknown> = {}) {
  return mount(MonthEntryRow, {
    props: {
      index: 0,
      removable: true,
      name: 'Gold 5g',
      category: 'commodities',
      amount: '500',
      quantity: '3',
      ...props,
    },
  })
}

describe('MonthEntryRow', () => {
  it('shows what the quantity adds up to', () => {
    expect(mountRow().text()).toContain('= 1.500,00 €')
  })

  it('shows no total for a single unit or an unreadable amount', () => {
    expect(mountRow({ quantity: '1' }).text()).not.toContain('=')
    expect(mountRow({ amount: '-' }).text()).not.toContain('=')
  })

  it('marks the quantity as a multiplier', () => {
    expect(mountRow().find('.networth-entry__quantity .amber-text-field__prefix').text()).toBe('×')
  })

  it('switches an amount between asset and liability', async () => {
    const wrapper = mountRow({ amount: '500' })
    const toggle = wrapper.find('[aria-label="Switch between asset and liability"]')

    await toggle.trigger('click')
    expect(wrapper.emitted('update:amount')?.at(-1)).toEqual(['-500'])

    await wrapper.setProps({ amount: '-500' })
    await toggle.trigger('click')
    expect(wrapper.emitted('update:amount')?.at(-1)).toEqual(['500'])
  })

  it('removes itself by a button named after the entry', async () => {
    const wrapper = mountRow()

    await wrapper.find('[aria-label="Remove Gold 5g"]').trigger('click')

    expect(wrapper.emitted('remove')).toHaveLength(1)
  })

  it('names an unnamed entry by its position and can be kept from removal', () => {
    const wrapper = mountRow({ name: '', index: 2, removable: false })

    expect(wrapper.find('[aria-label="Remove entry 3"]').attributes('disabled')).toBeDefined()
  })

  it('shows no errors until the month is saved, then each field’s first error', async () => {
    const wrapper = mountRow({ name: '', amount: '12,3,4' })

    expect(wrapper.findAll('[aria-invalid="true"]')).toHaveLength(0)

    await wrapper.setProps({ showErrors: true })

    expect(wrapper.text()).toContain('A name is required.')
    expect(wrapper.text()).toContain('Enter an amount in euros')
    expect(wrapper.text()).not.toContain('= ')
    expect(wrapper.findAll('[aria-invalid="true"]')).toHaveLength(2)
  })

  it('focuses its name when it was just added', async () => {
    const wrapper = mount(MonthEntryRow, {
      props: {
        index: 0,
        removable: true,
        name: '',
        category: null,
        amount: '',
        quantity: '1',
        autofocus: true,
      },
      attachTo: document.body,
    })

    expect(document.activeElement).toBe(wrapper.find('input').element)
    wrapper.unmount()
  })
})
