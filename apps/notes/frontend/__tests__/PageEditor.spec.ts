import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { AmberToastHost } from '@amber-hub/ui'
import { BODY_MAX_LENGTH, type Page } from '../../shared/types'
import PageEditor from '../PageEditor.vue'
import { fakeApi, summary, withBody } from './fakes'

const page: Page = withBody(summary('maths', 'Maths'), '# Groups')
const opened: { unmount: () => void }[] = []

function open(api = fakeApi([page]).api) {
  const events = { saved: vi.fn(), gone: vi.fn(), done: vi.fn() }
  const wrapper = mount(
    defineComponent({
      data: () => ({ shown: true }),
      render() {
        return h(AmberToastHost, null, () =>
          this.shown
            ? h(PageEditor, {
                page,
                api,
                onSaved: events.saved,
                onGone: events.gone,
                onDone: events.done,
              })
            : null,
        )
      },
    }),
    { attachTo: document.body },
  )
  opened.push(wrapper)
  const hide = async () => {
    ;(wrapper.vm as unknown as { shown: boolean }).shown = false
    await flushPromises()
  }
  return { wrapper, api, events, hide }
}

const status = (wrapper: ReturnType<typeof open>['wrapper']) =>
  wrapper.find('[role="status"]').text()

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  opened.splice(0).forEach((wrapper) => wrapper.unmount())
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('PageEditor', () => {
  it('starts with the page’s title and text, saved', () => {
    const { wrapper } = open()
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe('Maths')
    expect((wrapper.find('textarea').element as HTMLTextAreaElement).value).toBe('# Groups')
    expect(status(wrapper)).toBe('Saved')
  })

  it('saves the title and text a moment after typing stops', async () => {
    const { wrapper, api, events } = open()
    await wrapper.find('input').setValue('  Algebra ')
    await wrapper.find('textarea').setValue('# Rings')
    expect(status(wrapper)).toBe('Saving…')
    await vi.advanceTimersByTimeAsync(800)
    expect(api.updatePage.mock.calls).toEqual([['maths', { title: 'Algebra', body: '# Rings' }]])
    expect(events.saved).toHaveBeenCalledWith(expect.objectContaining({ title: 'Algebra' }))
    expect(status(wrapper)).toBe('Saved')
  })

  it('shows a banner while saving fails, and clears it once a retry works', async () => {
    const { api } = fakeApi([page])
    api.updatePage.mockRejectedValueOnce(new Error('offline'))
    const { wrapper } = open(api)
    await wrapper.find('textarea').setValue('offline text')
    await vi.advanceTimersByTimeAsync(800)
    expect(status(wrapper)).toBe('Not saved')
    expect(wrapper.text()).toContain('Your changes couldn’t be saved.')

    await vi.advanceTimersByTimeAsync(5000)
    expect(status(wrapper)).toBe('Saved')
    expect(wrapper.text()).not.toContain('couldn’t be saved')
  })

  it('holds back a title or text that is too long, and says why', async () => {
    const { wrapper, api } = open()
    await wrapper.find('input').setValue('a'.repeat(201))
    expect(wrapper.text()).toContain('Keep the title to 200 characters.')
    await wrapper.find('input').setValue('Algebra')
    await wrapper.find('textarea').setValue('a'.repeat(BODY_MAX_LENGTH + 1))
    expect(wrapper.text()).toContain('A page holds up to 200,000 characters.')
    expect(status(wrapper)).toBe('Not saved')
    await vi.advanceTimersByTimeAsync(2000)
    expect(api.updatePage).toHaveBeenCalledTimes(1)
    expect(api.updatePage).toHaveBeenCalledWith('maths', { title: 'Algebra', body: '# Groups' })

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Done')!
      .trigger('click')
    await flushPromises()
    expect(wrapper.emitted()).not.toHaveProperty('done')
  })

  it('Done saves at once, then finishes; a failed save keeps it open', async () => {
    const { api } = fakeApi([page])
    api.updatePage.mockRejectedValueOnce(new Error('offline'))
    const { wrapper, events } = open(api)
    const done = wrapper.findAll('button').find((b) => b.text() === 'Done')!

    await wrapper.find('textarea').setValue('first')
    await done.trigger('click')
    await flushPromises()
    expect(events.done).not.toHaveBeenCalled()

    await done.trigger('click')
    await flushPromises()
    expect(api.updatePage).toHaveBeenLastCalledWith('maths', { title: 'Maths', body: 'first' })
    expect(events.done).toHaveBeenCalledTimes(1)
  })

  it('saves at once on Ctrl+S or Cmd+S', async () => {
    const { wrapper, api } = open()
    await wrapper.find('textarea').setValue('quick')
    await wrapper.find('textarea').trigger('keydown', { key: 's', ctrlKey: true })
    await flushPromises()
    expect(api.updatePage).toHaveBeenCalledTimes(1)
    await wrapper.find('textarea').setValue('quicker')
    await wrapper.find('textarea').trigger('keydown', { key: 'S', metaKey: true })
    await flushPromises()
    expect(api.updatePage).toHaveBeenCalledTimes(2)
    await wrapper.find('textarea').trigger('keydown', { key: 's' })
    await flushPromises()
    expect(api.updatePage).toHaveBeenCalledTimes(2)
  })

  it('shows the text formatted in Preview', async () => {
    const { wrapper } = open()
    await wrapper
      .findAll('[role="radio"]')
      .find((b) => b.text() === 'Preview')!
      .trigger('click')
    expect(wrapper.find('.notes-editor__preview h2').text()).toBe('Groups')
    await wrapper
      .findAll('[role="radio"]')
      .find((b) => b.text() === 'Write')!
      .trigger('click')
    await wrapper.find('textarea').setValue('  ')
    await wrapper
      .findAll('[role="radio"]')
      .find((b) => b.text() === 'Preview')!
      .trigger('click')
    expect(wrapper.text()).toContain('Nothing to preview yet.')
  })

  it('saves what is left when it closes', async () => {
    const { wrapper, api, hide } = open()
    await wrapper.find('textarea').setValue('left behind')
    await hide()
    expect(api.updatePage).toHaveBeenCalledWith('maths', { title: 'Maths', body: 'left behind' })
    await vi.advanceTimersByTimeAsync(10_000)
    expect(api.updatePage).toHaveBeenCalledTimes(1)
  })

  it('says so, and stops trying, when what is left can’t be saved', async () => {
    const { api } = fakeApi([page])
    api.updatePage.mockRejectedValue(new Error('offline'))
    const { wrapper, hide } = open(api)
    await wrapper.find('textarea').setValue('lost')
    await hide()
    expect(document.body.textContent).toContain('Your last changes to “Maths” couldn’t be saved.')
    await vi.advanceTimersByTimeAsync(20_000)
    expect(api.updatePage).toHaveBeenCalledTimes(1)
  })

  it('reports a page deleted meanwhile', async () => {
    const { api, pages } = fakeApi([page])
    pages.clear()
    const { wrapper, events } = open(api)
    await wrapper.find('textarea').setValue('nowhere to go')
    await vi.advanceTimersByTimeAsync(800)
    expect(events.gone).toHaveBeenCalled()
    expect(events.saved).not.toHaveBeenCalled()
  })

  it('asks before the tab closes with changes unsaved', async () => {
    const { wrapper } = open()
    const quiet = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(quiet)
    expect(quiet.defaultPrevented).toBe(false)

    await wrapper.find('textarea').setValue('pending')
    const pending = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(pending)
    expect(pending.defaultPrevented).toBe(true)
  })

  describe('pictures', () => {
    const png = (name: string) => new File(['x'], name, { type: 'image/png' })

    function withFiles(type: string, field: string, files: File[]) {
      const event = new Event(type, { bubbles: true, cancelable: true })
      Object.defineProperty(event, field, {
        value: { files, types: files.length ? ['Files'] : [] },
      })
      return event
    }

    const textarea = (wrapper: ReturnType<typeof open>['wrapper']) =>
      wrapper.find('textarea').element as HTMLTextAreaElement

    it('puts a picked picture where the cursor is, uploading first', async () => {
      let finish!: (url: string) => void
      const { api } = fakeApi([page])
      api.uploadPicture.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)))
      const { wrapper } = open(api)
      textarea(wrapper).setSelectionRange(2, 2)

      const input = wrapper.find('input[type="file"]')
      Object.defineProperty(input.element, 'files', { value: [png('chart.png')] })
      await input.trigger('change')
      await flushPromises()
      expect(textarea(wrapper).value).toMatch(
        /^# \n!\[Uploading chart\.png…\]\(#upload-\d+\)\nGroups$/,
      )

      // A picture still uploading isn't saved with the page.
      await vi.advanceTimersByTimeAsync(800)
      expect(api.updatePage).toHaveBeenLastCalledWith('maths', {
        title: 'Maths',
        body: '# \nGroups',
      })

      finish('/resources/notes/files/p1')
      await flushPromises()
      expect(textarea(wrapper).value).toBe('# \n![chart](/resources/notes/files/p1)\nGroups')
      await vi.advanceTimersByTimeAsync(800)
      expect(api.updatePage).toHaveBeenLastCalledWith('maths', {
        title: 'Maths',
        body: '# \n![chart](/resources/notes/files/p1)\nGroups',
      })
    })

    it('takes pasted and dropped pictures, and leaves other pastes alone', async () => {
      const { wrapper, api } = open()
      textarea(wrapper).setSelectionRange(8, 8)
      const writer = wrapper.find('.notes-editor__writer').element

      const plain = withFiles('paste', 'clipboardData', [])
      writer.dispatchEvent(plain)
      expect(plain.defaultPrevented).toBe(false)

      const pasted = withFiles('paste', 'clipboardData', [png('a.png')])
      writer.dispatchEvent(pasted)
      expect(pasted.defaultPrevented).toBe(true)
      await flushPromises()

      const over = withFiles('dragover', 'dataTransfer', [png('b.png')])
      writer.dispatchEvent(over)
      expect(over.defaultPrevented).toBe(true)
      writer.dispatchEvent(withFiles('drop', 'dataTransfer', [png('b.png')]))
      await flushPromises()

      expect(api.uploadPicture).toHaveBeenCalledTimes(2)
      expect(textarea(wrapper).value).toContain('![a](/resources/notes/files/a.png-id)')
      expect(textarea(wrapper).value).toContain('![b](/resources/notes/files/b.png-id)')

      const emptyDrop = withFiles('drop', 'dataTransfer', [])
      writer.dispatchEvent(emptyDrop)
      expect(emptyDrop.defaultPrevented).toBe(false)
    })

    it('turns away files that are not pictures', async () => {
      const { wrapper, api } = open()
      const writer = wrapper.find('.notes-editor__writer').element
      writer.dispatchEvent(
        withFiles('drop', 'dataTransfer', [
          new File(['x'], 'notes.pdf', { type: 'application/pdf' }),
        ]),
      )
      await flushPromises()
      expect(api.uploadPicture).not.toHaveBeenCalled()
      expect(document.body.textContent).toContain('Only pictures can go into a page.')
      expect(textarea(wrapper).value).toBe('# Groups')
    })

    it('takes a failed upload back out, and says why', async () => {
      const { api } = fakeApi([page])
      api.uploadPicture
        .mockRejectedValueOnce(Object.assign(new Error('big'), { errorCode: 'APP_FILE_TOO_LARGE' }))
        .mockRejectedValueOnce(new Error('offline'))
      const { wrapper } = open(api)
      const writer = wrapper.find('.notes-editor__writer').element
      writer.dispatchEvent(withFiles('drop', 'dataTransfer', [png('huge.png'), png('lost.png')]))
      await flushPromises()

      // Only the line break that set the pictures apart is left.
      expect(textarea(wrapper).value).toBe('# Groups\n')
      expect(document.body.textContent).toContain('“huge.png” is over 10 MB, too large to add.')
      expect(document.body.textContent).toContain('“lost.png” couldn’t be added. Try again.')
    })
  })
})
