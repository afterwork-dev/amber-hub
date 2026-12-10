import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { AmberStatusMessage } from '@amber-hub/ui'
import ConfirmDialog from '../ConfirmDialog.vue'
import { button, dialogOpen } from './amberTestUtils'

function mountDialog(props: Record<string, unknown> = {}) {
  return mount(ConfirmDialog, {
    props: {
      modelValue: true,
      title: 'Delete transaction?',
      message: 'The payout of 4,50 € on 20.02.2026 will be deleted. This cannot be undone.',
      confirmText: 'Delete',
      ...props,
    },
    attachTo: document.body,
  })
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

    const labelId = wrapper.find('[role="dialog"]').attributes('aria-labelledby')

    expect(labelId).toBeTruthy()
    expect(document.getElementById(labelId as string)?.textContent?.trim()).toBe(
      'Delete transaction?',
    )
  })

  it('stays shut until it is opened', () => {
    expect(dialogOpen(mountDialog({ modelValue: false }))).toBe(false)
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
    await button(wrapper, 'Delete').find('button').trigger('click')
    expect(wrapper.emitted('confirm')).toBeUndefined()
  })

  it('cannot be cancelled mid-flight, when cancelling would change nothing', () => {
    expect(button(mountDialog({ busy: true }), 'Cancel').props('disabled')).toBe(true)
  })

  it('says nothing about an error until there is one', () => {
    expect(mountDialog().findComponent(AmberStatusMessage).exists()).toBe(false)
  })

  it('shows a failed deletion in the dialog, leaving the action to retry', () => {
    const wrapper = mountDialog({ error: 'The transaction could not be deleted.' })
    const alert = wrapper.findComponent(AmberStatusMessage)

    expect(alert.text()).toContain('could not be deleted')
    expect(alert.attributes('role')).toBe('alert')
    expect(button(wrapper, 'Delete').props('loading')).toBe(false)
  })
})
