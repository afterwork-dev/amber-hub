import { describe, it, expect } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import DeleteApiKeyDialog from '../DeleteApiKeyDialog.vue'
import { formatApiKeyDate } from '../../../utils/formatApiKey'

const apiKey = {
  id: 'k1',
  description: 'CI pipeline',
  createdAt: '2026-08-31T10:00:00.000Z',
  expiresAt: '2026-09-30T10:00:00.000Z',
}

function mountDialog(props: Record<string, unknown> = {}) {
  return mount(DeleteApiKeyDialog, {
    props: { modelValue: true, apiKey, deleting: false, error: null, ...props },
  })
}

function button(wrapper: VueWrapper, text: string) {
  const found = wrapper.findAll('button').find((candidate) => candidate.text() === text)
  if (!found) throw new Error(`no ${text} button`)
  return found
}

describe('DeleteApiKeyDialog', () => {
  it('opens as a modal titled Delete API key', () => {
    const dialog = mountDialog().get('dialog')

    expect(dialog.attributes('open')).toBeDefined()
    expect(dialog.get('h2').text()).toBe('Delete API key')
  })

  it('names the key by description and creation date, and warns it is permanent', () => {
    const text = mountDialog().get('dialog').text()

    expect(text).toContain('CI pipeline')
    expect(text).toContain(formatApiKeyDate(apiKey.createdAt))
    expect(text.toLowerCase()).toContain('undone')
  })

  it('shows the placeholder for a key with an empty description', () => {
    const text = mountDialog({ apiKey: { ...apiKey, description: '' } })
      .get('dialog')
      .text()

    expect(text).toContain('No description')
  })

  it('emits confirm when Delete is clicked', async () => {
    const wrapper = mountDialog()

    await button(wrapper, 'Delete').trigger('click')

    expect(wrapper.emitted('confirm')).toHaveLength(1)
  })

  it('closes without confirming when Cancel is clicked', async () => {
    const wrapper = mountDialog()

    await button(wrapper, 'Cancel').trigger('click')

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
    expect(wrapper.emitted('confirm')).toBeUndefined()
  })

  it('closes without confirming on Escape', async () => {
    const wrapper = mountDialog()

    await wrapper.get('dialog').trigger('keydown', { key: 'Escape' })

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
    expect(wrapper.emitted('confirm')).toBeUndefined()
  })

  it('shows the Delete button as busy and ignores clicks while deleting', async () => {
    const wrapper = mountDialog({ deleting: true })
    const confirm = wrapper.find('button[aria-busy="true"]')

    expect(confirm.exists()).toBe(true)
    await confirm.trigger('click')
    expect(wrapper.emitted('confirm')).toBeUndefined()
  })

  it('shows an error alert without closing', () => {
    const wrapper = mountDialog({ error: 'The API key could not be deleted.' })
    const alert = wrapper.get('[role="alert"]')

    expect(alert.text()).toContain('could not be deleted')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
})
