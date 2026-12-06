import { describe, it, expect } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import NewApiKeyDialog from '../NewApiKeyDialog.vue'

function mountDialog(props: Record<string, unknown> = {}) {
  return mount(NewApiKeyDialog, {
    props: { modelValue: true, ...props },
  })
}

function controlLabelled(wrapper: VueWrapper, label: string, tag: 'input' | 'select') {
  const found = wrapper.findAll('label').find((candidate) => candidate.text() === label)
  if (!found) throw new Error(`no ${label} label`)
  return wrapper.get<HTMLInputElement & HTMLSelectElement>(`${tag}#${found.attributes('for')}`)
}

const description = (wrapper: VueWrapper) => controlLabelled(wrapper, 'Description', 'input')
const validity = (wrapper: VueWrapper) => controlLabelled(wrapper, 'Validity', 'select')

function button(wrapper: VueWrapper, text: string) {
  const found = wrapper.findAll('button').find((candidate) => candidate.text() === text)
  if (!found) throw new Error(`no button labelled "${text}"`)
  return found
}

describe('NewApiKeyDialog fields', () => {
  it('opens as a modal titled New API key', () => {
    const dialog = mountDialog().get('dialog')

    expect(dialog.attributes('open')).toBeDefined()
    expect(dialog.get('h2').text()).toBe('New API key')
  })

  it('offers a description field and a validity select', () => {
    const wrapper = mountDialog()

    expect(description(wrapper).exists()).toBe(true)
    expect(validity(wrapper).exists()).toBe(true)
  })

  it('opens with an empty description', () => {
    expect(description(mountDialog()).element.value).toBe('')
  })

  it('offers exactly 30, 60 and 90 days', () => {
    const options = validity(mountDialog()).findAll('option')

    expect(options.map((option) => option.text())).toEqual(['30 days', '60 days', '90 days'])
    expect(options.map((option) => option.attributes('value'))).toEqual(['30', '60', '90'])
  })

  it('preselects 30 days', () => {
    expect(validity(mountDialog()).element.value).toBe('30')
  })
})

describe('NewApiKeyDialog submission', () => {
  it('emits create with the selected validity and no description', async () => {
    const wrapper = mountDialog()

    await button(wrapper, 'Create').trigger('click')
    await flushPromises()

    expect(wrapper.emitted('create')?.[0]).toEqual([{ validityDays: 30 }])
  })

  it('emits create with the chosen validity and description', async () => {
    const wrapper = mountDialog()

    await description(wrapper).setValue('CI pipeline')
    await validity(wrapper).setValue('60')
    await button(wrapper, 'Create').trigger('click')
    await flushPromises()

    expect(wrapper.emitted('create')?.[0]).toEqual([
      { validityDays: 60, description: 'CI pipeline' },
    ])
  })

  it('trims the description and omits it when it is only whitespace', async () => {
    const wrapper = mountDialog()

    await description(wrapper).setValue('   ')
    await button(wrapper, 'Create').trigger('click')
    await flushPromises()

    expect(wrapper.emitted('create')?.[0]).toEqual([{ validityDays: 30 }])
  })

  it('does not emit create and explains why when the description exceeds 200 characters', async () => {
    const wrapper = mountDialog()

    await description(wrapper).setValue('x'.repeat(201))
    await button(wrapper, 'Create').trigger('click')
    await flushPromises()

    expect(wrapper.emitted('create')).toBeUndefined()
    expect(description(wrapper).attributes('aria-invalid')).toBe('true')
    expect(wrapper.text()).toContain('Keep the description to 200 characters or fewer.')
  })

  it('does not flag a long description until Create is clicked', async () => {
    const wrapper = mountDialog()

    await description(wrapper).setValue('x'.repeat(201))

    expect(description(wrapper).attributes('aria-invalid')).toBeUndefined()
  })

  it('accepts a description of exactly 200 characters', async () => {
    const wrapper = mountDialog()

    await description(wrapper).setValue('x'.repeat(200))
    await button(wrapper, 'Create').trigger('click')
    await flushPromises()

    expect(wrapper.emitted('create')).toBeTruthy()
  })

  it('emits update:modelValue false when cancelled', async () => {
    const wrapper = mountDialog()

    await button(wrapper, 'Cancel').trigger('click')

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false])
    expect(wrapper.emitted('create')).toBeUndefined()
  })
})

describe('NewApiKeyDialog while saving', () => {
  it('shows the Create button as busy and ignores clicks', async () => {
    const wrapper = mountDialog({ saving: true })

    expect(button(wrapper, 'Create').attributes('aria-busy')).toBe('true')
    await button(wrapper, 'Create').trigger('click')
    expect(wrapper.emitted('create')).toBeUndefined()
  })

  it('leaves the Create button active when idle', () => {
    expect(button(mountDialog(), 'Create').attributes('aria-busy')).toBeUndefined()
  })
})

describe('NewApiKeyDialog error handling', () => {
  it('shows the error message without clearing the inputs', async () => {
    const wrapper = mountDialog()
    await description(wrapper).setValue('CI pipeline')
    await validity(wrapper).setValue('90')

    await wrapper.setProps({ error: 'The API key could not be created.' })

    expect(wrapper.get('[role="alert"]').text()).toContain('could not be created')
    expect(description(wrapper).element.value).toBe('CI pipeline')
    expect(validity(wrapper).element.value).toBe('90')
  })

  it('shows no alert when there is no error', () => {
    expect(mountDialog().find('[role="alert"]').exists()).toBe(false)
  })
})

describe('NewApiKeyDialog reset', () => {
  it('clears the inputs and errors back to their defaults when the dialog closes', async () => {
    const wrapper = mountDialog()
    await description(wrapper).setValue('x'.repeat(201))
    await validity(wrapper).setValue('90')
    await button(wrapper, 'Create').trigger('click')

    await wrapper.setProps({ modelValue: false })
    await wrapper.setProps({ modelValue: true })

    expect(description(wrapper).element.value).toBe('')
    expect(description(wrapper).attributes('aria-invalid')).toBeUndefined()
    expect(validity(wrapper).element.value).toBe('30')
  })
})
