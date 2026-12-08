import { describe, it, expect } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { AmberButton, AmberDialog, AmberStatusMessage } from '@amber-hub/ui'
import ConfirmDialog from '../ConfirmDialog.vue'

function mountDialog(props: Record<string, unknown> = {}) {
  return mount(ConfirmDialog, {
    props: {
      modelValue: true,
      title: 'Delete transaction?',
      message: 'The payout of 4,50 € on 20.02.2026 will be deleted. This cannot be undone.',
      confirmText: 'Delete',
      ...props,
    },
  })
}

function button(wrapper: VueWrapper, text: string) {
  const found = wrapper
    .findAllComponents(AmberButton)
    .find((candidate) => candidate.text() === text)

  if (!found) throw new Error(`no button labelled "${text}"`)
  return found
}

describe('ConfirmDialog', () => {
  it('asks the question it was given', () => {
    const wrapper = mountDialog()

    expect(wrapper.find('h2').text()).toBe('Delete transaction?')
    expect(wrapper.text()).toContain('The payout of 4,50 € on 20.02.2026 will be deleted.')
  })

  it('warns that the deletion cannot be undone', () => {
    expect(mountDialog().text()).toContain('cannot be undone')
  })

  it('names the destructive action rather than saying “OK”', () => {
    expect(button(mountDialog(), 'Delete').exists()).toBe(true)
  })

  it('marks the confirming action as destructive (Constitution III)', () => {
    expect(button(mountDialog(), 'Delete').props('variant')).toBe('danger')
  })

  it('offers a way out beside the destructive action', () => {
    expect(button(mountDialog(), 'Cancel').exists()).toBe(true)
  })

  it('ties its title to the dialog for assistive technology', () => {
    const wrapper = mountDialog()
    const dialog = wrapper.find('[role="dialog"]')
    const labelId = dialog.attributes('aria-labelledby')

    expect(labelId).toBeTruthy()
    expect(wrapper.find(`[id="${labelId}"]`).text()).toBe('Delete transaction?')
  })

  it('stays shut until it is opened', () => {
    const wrapper = mountDialog({ modelValue: false })

    expect(wrapper.findComponent(AmberDialog).props('modelValue')).toBe(false)
    expect(wrapper.find('dialog').attributes('open')).toBeUndefined()
  })

  it('deletes nothing of its own accord: only the confirm button confirms', async () => {
    const wrapper = mountDialog()

    await button(wrapper, 'Cancel').trigger('click')

    expect(wrapper.emitted('confirm')).toBeUndefined()
  })

  it('closes on cancel', async () => {
    const wrapper = mountDialog()

    await button(wrapper, 'Cancel').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
  })

  it('asks the caller to delete, rather than deleting itself', async () => {
    const wrapper = mountDialog()

    await button(wrapper, 'Delete').trigger('click')

    expect(wrapper.emitted('confirm')).toHaveLength(1)
  })

  it('does not close itself on confirm: the caller decides once the work is done', async () => {
    const wrapper = mountDialog()

    await button(wrapper, 'Delete').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('cannot be confirmed twice while the deletion is in flight', async () => {
    const wrapper = mountDialog({ busy: true })

    expect(button(wrapper, 'Delete').props('loading')).toBe(true)
    await button(wrapper, 'Delete').trigger('click')
    expect(wrapper.emitted('confirm')).toBeUndefined()
  })

  it('cannot be cancelled mid-flight, when cancelling would change nothing', () => {
    const wrapper = mountDialog({ busy: true })

    expect(button(wrapper, 'Cancel').props('disabled')).toBe(true)
    expect(wrapper.findComponent(AmberDialog).props('persistent')).toBe(true)
  })

  it('says nothing about an error until there is one', () => {
    expect(mountDialog().findComponent(AmberStatusMessage).exists()).toBe(false)
  })

  it('shows a failed deletion in the dialog, leaving the action to retry', () => {
    const wrapper = mountDialog({ error: 'The transaction could not be deleted.' })
    const alert = wrapper.findComponent(AmberStatusMessage)

    expect(alert.text()).toContain('could not be deleted')
    expect(alert.props('variant')).toBe('error')
    expect(button(wrapper, 'Delete').props('disabled')).toBe(false)
    expect(button(wrapper, 'Delete').props('loading')).toBe(false)
  })
})
