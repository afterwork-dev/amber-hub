import { describe, it, expect, afterEach } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { AmberStatusMessage, AmberTextField } from '@amber-hub/ui'
import NewAssetDialog from '../NewAssetDialog.vue'
import { button } from './amberTestUtils'

let mounted: VueWrapper[] = []

// Attached, because Save is a submit button tied to the form by its `form` attribute.
function mountDialog(props: Record<string, unknown> = {}) {
  const wrapper = mount(NewAssetDialog, {
    props: { modelValue: true, ...props },
    attachTo: document.body,
  })
  mounted.push(wrapper)
  return wrapper
}

afterEach(() => {
  mounted.forEach((wrapper) => wrapper.unmount())
  mounted = []
})

function field(wrapper: VueWrapper, label: string) {
  const found = wrapper
    .findAllComponents(AmberTextField)
    .find((candidate) => candidate.props('label') === label)

  if (!found) throw new Error(`no field labelled "${label}"`)
  return found
}

function messagesOf(wrapper: VueWrapper, label: string): string[] {
  return field(wrapper, label)
    .findAll('.amber-field__error')
    .map((node) => node.text())
}

describe('NewAssetDialog', () => {
  it('offers a Name field and an optional Booking name field', () => {
    const wrapper = mountDialog()

    expect(field(wrapper, 'Name').exists()).toBe(true)
    expect(field(wrapper, 'Booking name').exists()).toBe(true)
  })

  it('opens with both fields empty', () => {
    const wrapper = mountDialog()

    expect(field(wrapper, 'Name').props('modelValue')).toBeFalsy()
    expect(field(wrapper, 'Booking name').props('modelValue')).toBeFalsy()
  })

  it('emits the trimmed name on save', async () => {
    const wrapper = mountDialog()
    await field(wrapper, 'Name').setValue('  Vanguard FTSE All-World  ')

    await button(wrapper, 'Save').trigger('click')
    await flushPromises()

    expect(wrapper.emitted('save')?.[0]).toEqual([{ name: 'Vanguard FTSE All-World' }])
  })

  it('emits the trimmed booking name when one is given', async () => {
    const wrapper = mountDialog()
    await field(wrapper, 'Name').setValue('Vanguard')
    await field(wrapper, 'Booking name').setValue('  VANG FTSE AW  ')

    await button(wrapper, 'Save').trigger('click')
    await flushPromises()

    expect(wrapper.emitted('save')?.[0]).toEqual([
      { name: 'Vanguard', bookingName: 'VANG FTSE AW' },
    ])
  })

  it('omits a blank or whitespace-only booking name rather than sending it', async () => {
    const wrapper = mountDialog()
    await field(wrapper, 'Name').setValue('Vanguard')
    await field(wrapper, 'Booking name').setValue('   ')

    await button(wrapper, 'Save').trigger('click')
    await flushPromises()

    expect(wrapper.emitted('save')?.[0]).toEqual([{ name: 'Vanguard' }])
  })

  it('starts the booking name blank again after being cancelled with data in it', async () => {
    const wrapper = mountDialog()
    await field(wrapper, 'Booking name').setValue('VANG')

    await button(wrapper, 'Cancel').trigger('click')
    await wrapper.setProps({ modelValue: false })
    await wrapper.setProps({ modelValue: true })

    expect(field(wrapper, 'Booking name').props('modelValue')).toBeFalsy()
  })

  it('presents Save as the primary action, and Cancel as a secondary one', () => {
    const wrapper = mountDialog()

    expect(button(wrapper, 'Save').props('variant')).toBe('primary')
    expect(button(wrapper, 'Cancel').props('variant')).toBe('secondary')
  })

  it('starts blank again after being cancelled with data in it', async () => {
    const wrapper = mountDialog()
    await field(wrapper, 'Name').setValue('Vanguard')

    await button(wrapper, 'Cancel').trigger('click')
    expect(wrapper.emitted('save')).toBeUndefined()

    await wrapper.setProps({ modelValue: false })
    await wrapper.setProps({ modelValue: true })

    expect(field(wrapper, 'Name').props('modelValue')).toBeFalsy()
  })

  it('starts blank again after a save', async () => {
    const wrapper = mountDialog()
    await field(wrapper, 'Name').setValue('Vanguard')
    await button(wrapper, 'Save').trigger('click')
    await flushPromises()

    await wrapper.setProps({ modelValue: false })
    await wrapper.setProps({ modelValue: true })

    expect(field(wrapper, 'Name').props('modelValue')).toBeFalsy()
  })

  it('shows a save failure without discarding what was typed', async () => {
    const wrapper = mountDialog({ error: 'The asset could not be saved.' })
    await field(wrapper, 'Name').setValue('Vanguard')

    expect(wrapper.findComponent(AmberStatusMessage).text()).toContain('could not be saved')
    expect(field(wrapper, 'Name').props('modelValue')).toBe('Vanguard')
  })

  it('says nothing when there is no failure', () => {
    expect(mountDialog().findComponent(AmberStatusMessage).exists()).toBe(false)
  })

  it('announces a save failure rather than only showing it', () => {
    const alert = mountDialog({ error: 'The asset could not be saved.' }).findComponent(
      AmberStatusMessage,
    )

    expect(alert.attributes('role')).toBe('alert')
  })

  it('names itself for assistive technology', () => {
    const wrapper = mountDialog()

    const labelId = wrapper.find('[role="dialog"]').attributes('aria-labelledby')

    expect(labelId).toBeTruthy()
    expect(document.getElementById(labelId as string)?.textContent?.trim()).toBe('New asset')
  })

  it('titles the dialog with a heading below the app’s own', () => {
    const wrapper = mountDialog()
    const labelId = wrapper.find('[role="dialog"]').attributes('aria-labelledby')

    expect(document.getElementById(labelId as string)?.tagName).toBe('H2')
  })

  it('saves on Enter, as a form does', async () => {
    const wrapper = mountDialog()
    await field(wrapper, 'Name').setValue('Vanguard')

    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('save')?.[0]).toEqual([{ name: 'Vanguard' }])
  })

  it('blocks Save while a save is already in flight', async () => {
    const wrapper = mountDialog({ saving: true })
    await field(wrapper, 'Name').setValue('Vanguard')

    await button(wrapper, 'Save').trigger('click')
    await button(wrapper, 'Save').trigger('click')
    await flushPromises()

    expect(button(wrapper, 'Save').props('loading')).toBe(true)
    expect(wrapper.emitted('save')).toBeUndefined()

    await wrapper.find('form').trigger('submit')
    expect(wrapper.emitted('save')).toBeUndefined()
  })

  it('shows the in-flight save on the Save control', () => {
    expect(button(mountDialog({ saving: true }), 'Save').props('loading')).toBe(true)
    expect(button(mountDialog(), 'Save').props('loading')).toBe(false)
  })
})

describe('NewAssetDialog — validation', () => {
  it('says nothing is wrong until the user tries to save', async () => {
    const wrapper = mountDialog()
    await flushPromises()

    expect(messagesOf(wrapper, 'Name')).toHaveLength(0)
  })

  it('saves nothing and marks the name when it is empty', async () => {
    const wrapper = mountDialog()

    await button(wrapper, 'Save').trigger('click')
    await flushPromises()

    expect(wrapper.emitted('save')).toBeUndefined()
    expect(wrapper.props('modelValue')).toBe(true)
    expect(messagesOf(wrapper, 'Name').join()).toBe('A name is required.')
  })

  it('lets the asset through once a name is given', async () => {
    const wrapper = mountDialog()
    await button(wrapper, 'Save').trigger('click')
    await flushPromises()
    expect(wrapper.emitted('save')).toBeUndefined()

    await field(wrapper, 'Name').setValue('Vanguard')
    await button(wrapper, 'Save').trigger('click')
    await flushPromises()

    expect(messagesOf(wrapper, 'Name')).toHaveLength(0)
    expect(wrapper.emitted('save')).toHaveLength(1)
  })

  it('drops a field’s message once the field is edited', async () => {
    const wrapper = mountDialog()
    await button(wrapper, 'Save').trigger('click')
    expect(messagesOf(wrapper, 'Name')).toHaveLength(1)

    await field(wrapper, 'Name').setValue('V')

    expect(messagesOf(wrapper, 'Name')).toHaveLength(0)
  })

  it('links a field’s message to its input', async () => {
    const wrapper = mountDialog()
    await button(wrapper, 'Save').trigger('click')

    const input = field(wrapper, 'Name').find('input')
    expect(input.attributes('aria-invalid')).toBe('true')
    const describedBy = input.attributes('aria-describedby') ?? ''
    expect(describedBy.split(' ').map((id) => document.getElementById(id)?.textContent)).toContain(
      'A name is required.',
    )
  })

  it('saves nothing and marks an over-long booking name', async () => {
    const wrapper = mountDialog()
    await field(wrapper, 'Name').setValue('Vanguard')
    await field(wrapper, 'Booking name').setValue('x'.repeat(201))

    await button(wrapper, 'Save').trigger('click')
    await flushPromises()

    expect(wrapper.emitted('save')).toBeUndefined()
    expect(messagesOf(wrapper, 'Booking name').join()).toMatch(/200 characters or fewer/)
  })
})
