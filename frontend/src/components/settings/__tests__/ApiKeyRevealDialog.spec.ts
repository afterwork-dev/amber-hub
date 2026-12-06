import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import ApiKeyRevealDialog from '../ApiKeyRevealDialog.vue'

const API_KEY = 'ahk_test-key-value'

const writeText = vi.fn()

function mountDialog(props: Record<string, unknown> = {}) {
  return mount(ApiKeyRevealDialog, {
    props: { modelValue: true, apiKey: API_KEY, ...props },
  })
}

function copyButton(wrapper: VueWrapper) {
  return wrapper.get('button[aria-label="Copy API key"]')
}

function doneButton(wrapper: VueWrapper) {
  const found = wrapper.findAll('button').find((candidate) => candidate.text() === 'Done')
  if (!found) throw new Error('no Done button')
  return found
}

function keyField(wrapper: VueWrapper) {
  return wrapper.get<HTMLInputElement>('input')
}

beforeEach(() => {
  writeText.mockReset().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
})

afterEach(() => {
  Reflect.deleteProperty(navigator, 'clipboard')
})

describe('ApiKeyRevealDialog display', () => {
  it('shows the key in a read-only field labelled API key', () => {
    const wrapper = mountDialog()
    const field = keyField(wrapper)

    expect(field.element.value).toBe(API_KEY)
    expect(field.attributes('readonly')).toBeDefined()
    expect(wrapper.get(`label[for="${field.attributes('id')}"]`).text()).toBe('API key')
  })

  it('warns that the key cannot be shown again', () => {
    expect(mountDialog().get('dialog').text()).toContain('cannot be shown again')
  })

  it('is persistent, so Escape cannot discard the key', async () => {
    const wrapper = mountDialog()

    await wrapper.get('dialog').trigger('keydown', { key: 'Escape' })

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
})

describe('ApiKeyRevealDialog copy', () => {
  it('writes the exact key to the clipboard and confirms', async () => {
    const wrapper = mountDialog()

    await copyButton(wrapper).trigger('click')
    await flushPromises()

    expect(writeText).toHaveBeenCalledWith(API_KEY)
    expect(copyButton(wrapper).text()).toBe('Copied')
    expect(wrapper.get('[role="status"].amber-sr-only').text()).toBe('API key copied to clipboard')
  })

  it('falls back to a manual-copy hint when the clipboard is unavailable', async () => {
    writeText.mockRejectedValue(new Error('denied'))
    const wrapper = mountDialog()

    await copyButton(wrapper).trigger('click')
    await flushPromises()

    expect(wrapper.get('[role="alert"]').text()).toContain('copy it manually')
    expect(keyField(wrapper).element.value).toBe(API_KEY)
  })

  it('resets the copy state when reopened for a new key', async () => {
    const wrapper = mountDialog()
    await copyButton(wrapper).trigger('click')
    await flushPromises()

    await wrapper.setProps({ modelValue: false })
    await wrapper.setProps({ modelValue: true })

    expect(copyButton(wrapper).text()).toBe('Copy')
  })
})

describe('ApiKeyRevealDialog dismissal', () => {
  it('emits update:modelValue false when Done is clicked', async () => {
    const wrapper = mountDialog()

    await doneButton(wrapper).trigger('click')

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false])
  })

  it('does not close on its own before Done is clicked', async () => {
    const wrapper = mountDialog()

    await copyButton(wrapper).trigger('click')
    await flushPromises()

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
})
