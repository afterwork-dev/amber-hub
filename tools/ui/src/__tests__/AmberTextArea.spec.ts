import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { AmberTextArea } from '../index'

describe('AmberTextArea', () => {
  it('syncs the textarea value with modelValue', async () => {
    const wrapper = mount(AmberTextArea, { props: { modelValue: 'a', label: 'Body' } })
    const textarea = wrapper.find('textarea')
    expect(textarea.element.value).toBe('a')
    await wrapper.setProps({ modelValue: 'b\nc' })
    expect(textarea.element.value).toBe('b\nc')
    await textarea.setValue('# Title\n\nText')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['# Title\n\nText'])
  })

  it('links the label to a generated id, unique per instance', () => {
    const first = mount(AmberTextArea, { props: { label: 'Body' } })
    const second = mount(AmberTextArea, { props: { label: 'Body' } })
    const id = first.find('textarea').attributes('id')
    expect(id).toBeTruthy()
    expect(first.find('label').attributes('for')).toBe(id)
    expect(second.find('textarea').attributes('id')).not.toBe(id)
  })

  it('wires hint and error through aria-describedby and aria-invalid', () => {
    const props = { label: 'Body', id: 'x' }
    const both = mount(AmberTextArea, { props: { ...props, hint: 'Markdown', error: 'Required' } })
    const textarea = both.find('textarea')
    expect(textarea.attributes('aria-describedby')).toBe('x-hint x-error')
    expect(both.find('#x-hint').text()).toBe('Markdown')
    expect(both.find('#x-error').text()).toBe('Required')
    expect(textarea.attributes('aria-invalid')).toBe('true')
    expect(both.classes()).toContain('amber-text-area--error')

    const none = mount(AmberTextArea, { props: { ...props, error: '' } })
    expect(none.find('textarea').attributes('aria-describedby')).toBeUndefined()
    expect(none.find('textarea').attributes('aria-invalid')).toBeUndefined()
    expect(none.classes()).not.toContain('amber-text-area--error')
  })

  it('shows 4 rows by default and takes rows', () => {
    const wrapper = mount(AmberTextArea, { props: { label: 'Body' } })
    expect(wrapper.find('textarea').attributes('rows')).toBe('4')
    const tall = mount(AmberTextArea, { props: { label: 'Body', rows: 12 } })
    expect(tall.find('textarea').attributes('rows')).toBe('12')
  })

  it('mirrors the text into the box only with autoGrow', async () => {
    const fixed = mount(AmberTextArea, { props: { label: 'Body', modelValue: 'One' } })
    expect(fixed.classes()).not.toContain('amber-text-area--auto-grow')
    expect(fixed.find('.amber-text-area__box').attributes('data-value')).toBeUndefined()

    const growing = mount(AmberTextArea, {
      props: { label: 'Body', modelValue: 'One', autoGrow: true },
    })
    expect(growing.classes()).toContain('amber-text-area--auto-grow')
    const box = growing.find('.amber-text-area__box')
    expect(box.attributes('data-value')).toBe('One')
    await growing.setProps({ modelValue: 'One\nTwo\n' })
    expect(box.attributes('data-value')).toBe('One\nTwo\n')
  })

  it('disables the textarea and marks the root', () => {
    const wrapper = mount(AmberTextArea, { props: { label: 'Body', disabled: true } })
    expect(wrapper.find('textarea').attributes('disabled')).toBeDefined()
    expect(wrapper.classes()).toContain('amber-text-area--disabled')
  })

  it('uses aria-label without a visible label', () => {
    const wrapper = mount(AmberTextArea, { props: { ariaLabel: 'Note text' } })
    expect(wrapper.find('label').exists()).toBe(false)
    expect(wrapper.find('textarea').attributes('aria-label')).toBe('Note text')
  })

  it('puts class on the root and other attributes and listeners on the textarea', async () => {
    const pasted: Event[] = []
    const wrapper = mount(AmberTextArea, {
      props: { label: 'Body', placeholder: 'Write in Markdown' },
      attrs: { name: 'body', class: 'extra', onPaste: (event: Event) => pasted.push(event) },
    })
    expect(wrapper.classes()).toContain('extra')
    const textarea = wrapper.find('textarea')
    expect(textarea.classes()).not.toContain('extra')
    expect(textarea.attributes('name')).toBe('body')
    expect(textarea.attributes('placeholder')).toBe('Write in Markdown')
    await textarea.trigger('paste')
    expect(pasted).toHaveLength(1)
  })
})
