import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import { fakeApi, mountNotes, summary } from './fakes'

const notebook = [
  summary('maths', 'Maths', null, 0),
  summary('algebra', 'Algebra', 'maths', 0),
  summary('groups', 'Groups', 'algebra', 0),
  summary('reading', 'Reading list', null, 1),
]

let mounted: ReturnType<typeof mountNotes> | null = null
function open(path = '/', api = fakeApi(notebook).api) {
  mounted = mountNotes({ path, api })
  return { ...mounted, api }
}

const titles = (wrapper: ReturnType<typeof mountNotes>['wrapper']) =>
  wrapper.findAll('.amber-tree__title').map((title) => title.text())

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  mounted?.wrapper.unmount()
  mounted = null
  vi.restoreAllMocks()
})

describe('NotesApp on a phone-width screen', () => {
  it('lists the top-level pages at the start page', async () => {
    const { wrapper } = open()
    expect(wrapper.text()).toContain('Loading pages…')
    await flushPromises()
    expect(titles(wrapper)).toEqual(['Maths', 'Reading list'])
    expect(wrapper.find('.notes__page').exists()).toBe(false)
  })

  it('opens a picked page, without the list', async () => {
    const { wrapper, context, api } = open()
    await flushPromises()
    await wrapper.findAll('.amber-tree__label')[1]!.trigger('click')
    await flushPromises()

    expect(context.navigate).toHaveBeenCalledWith('/n/reading')
    expect(api.getPage).toHaveBeenCalledWith('reading')
    expect(wrapper.find('.notes-view h1').text()).toBe('Reading list')
    expect(wrapper.find('.notes-list').exists()).toBe(false)
  })

  it('goes back to the list from a page', async () => {
    const { wrapper, context } = open('/n/maths')
    await flushPromises()
    await wrapper.find('[aria-label="Back to pages"]').trigger('click')
    await flushPromises()
    expect(context.navigate).toHaveBeenLastCalledWith('/')
    expect(titles(wrapper)).toContain('Maths')
  })

  it('reads a page once, and shows it again from memory when it comes back', async () => {
    const { wrapper, context, api } = open('/n/maths')
    await flushPromises()
    context.navigate('/n/reading')
    await flushPromises()
    context.navigate('/n/maths')
    await flushPromises()
    expect(wrapper.find('.notes-view h1').text()).toBe('Maths')
    expect(api.getPage.mock.calls).toEqual([['maths'], ['reading']])
  })

  it('says so when a page does not exist, with a way back', async () => {
    const { wrapper, context } = open('/n/nope')
    await flushPromises()
    expect(wrapper.text()).toContain('This page doesn’t exist')
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Back to notes')!
      .trigger('click')
    expect(context.navigate).toHaveBeenCalledWith('/')
  })

  it('offers to try again when the list or a page fails to load', async () => {
    const { api } = fakeApi(notebook)
    api.listPages.mockRejectedValueOnce(new Error('offline'))
    api.getPage.mockRejectedValueOnce(new Error('offline'))
    const { wrapper } = open('/n/maths', api)
    await flushPromises()
    expect(wrapper.text()).toContain('This page couldn’t be loaded.')

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Try again')!
      .trigger('click')
    await flushPromises()
    expect(wrapper.find('.notes-view h1').text()).toBe('Maths')
    expect(api.getPage).toHaveBeenCalledTimes(2)
  })

  it('shows an empty notebook, and an error with a retry when the list fails', async () => {
    const { api } = fakeApi([])
    api.listPages.mockRejectedValueOnce(new Error('offline'))
    const { wrapper } = open('/', api)
    await flushPromises()
    expect(wrapper.text()).toContain('Your pages couldn’t be loaded.')
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Try again')!
      .trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('No pages yet')
  })

  it('opens the pages above the open page, and the page itself once', async () => {
    const { wrapper, context } = open('/n/algebra')
    await flushPromises()
    expect(titles(wrapper)).toEqual([])
    context.navigate('/')
    await flushPromises()
    expect(titles(wrapper)).toEqual(['Maths', 'Algebra', 'Groups', 'Reading list'])
    expect(JSON.parse(window.localStorage.getItem('amber-notes.expanded')!)).toEqual([
      'maths',
      'algebra',
    ])
  })

  it('keeps the open pages from the last visit', async () => {
    window.localStorage.setItem('amber-notes.expanded', JSON.stringify(['maths', 7]))
    const { wrapper } = open()
    await flushPromises()
    expect(titles(wrapper)).toEqual(['Maths', 'Algebra', 'Reading list'])
  })

  it('ignores a stored list of open pages it cannot read', async () => {
    window.localStorage.setItem('amber-notes.expanded', '{nope')
    const { wrapper } = open()
    await flushPromises()
    expect(titles(wrapper)).toEqual(['Maths', 'Reading list'])
  })

  it('creates a page and opens it for editing', async () => {
    const { wrapper, context, api } = open()
    await flushPromises()
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'New page')!
      .trigger('click')
    await flushPromises()
    expect(api.createPage).toHaveBeenCalledWith({ parentId: null, title: '' })
    expect(context.navigate).toHaveBeenLastCalledWith('/n/new-1/edit')
    expect(wrapper.find('.notes-editor').exists()).toBe(true)
  })

  it('creates a subpage from the page menu, under an opened parent', async () => {
    const { wrapper, context, api } = open('/n/reading')
    await flushPromises()
    await wrapper
      .findAll('[role="menuitem"]')
      .find((b) => b.text() === 'New subpage')!
      .trigger('click')
    await flushPromises()
    expect(api.createPage).toHaveBeenCalledWith({ parentId: 'reading', title: '' })
    expect(context.navigate).toHaveBeenLastCalledWith('/n/new-1/edit')
  })

  it('says so when a page cannot be created', async () => {
    const { api } = fakeApi(notebook)
    api.createPage.mockRejectedValueOnce(new Error('offline'))
    const { wrapper, context } = open('/', api)
    await flushPromises()
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'New page')!
      .trigger('click')
    await flushPromises()
    expect(document.body.textContent).toContain('The page couldn’t be created.')
    expect(context.navigate).not.toHaveBeenCalled()
  })

  it('edits in place: Edit and Done swap between reading and editing the page', async () => {
    const { wrapper, context } = open('/n/maths')
    await flushPromises()
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Edit')!
      .trigger('click')
    await flushPromises()
    expect(context.navigate).toHaveBeenLastCalledWith('/n/maths/edit', { replace: true })
    expect(wrapper.find('.notes-editor').exists()).toBe(true)

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Done')!
      .trigger('click')
    await flushPromises()
    expect(context.navigate).toHaveBeenLastCalledWith('/n/maths', { replace: true })
    expect(wrapper.find('.notes-view').exists()).toBe(true)
  })

  it('takes saved changes into the list and the page', async () => {
    vi.useFakeTimers()
    try {
      const { wrapper, context } = open('/n/reading/edit')
      await flushPromises()
      await wrapper.find('input[placeholder="Untitled"]').setValue('Books')
      await vi.advanceTimersByTimeAsync(1000)
      context.navigate('/')
      await flushPromises()
      expect(titles(wrapper)).toContain('Books')
    } finally {
      vi.useRealTimers()
    }
  })

  async function askToDelete(path: string, api = fakeApi(notebook).api) {
    const opened = open(path, api)
    await flushPromises()
    await opened.wrapper
      .findAll('[role="menuitem"]')
      .find((b) => b.text() === 'Delete page')!
      .trigger('click')
    await flushPromises()
    return opened
  }

  const dialogButton = (label: string) =>
    [...document.querySelectorAll<HTMLButtonElement>('dialog button')].find(
      (button) => button.textContent?.trim() === label,
    )!

  it('deletes a page and the pages under it once confirmed, then shows its parent', async () => {
    const { wrapper, context, api } = await askToDelete('/n/algebra')
    expect(document.querySelector('dialog')?.textContent).toContain(
      'The page and the page under it are deleted for good.',
    )
    dialogButton('Delete').click()
    await flushPromises()
    expect(api.deletePage).toHaveBeenCalledWith('algebra')
    expect(context.navigate).toHaveBeenLastCalledWith('/n/maths')
    context.navigate('/')
    await flushPromises()
    expect(titles(wrapper)).toEqual(['Maths', 'Reading list'])
  })

  it('goes to the start page after deleting a top-level page', async () => {
    const { context } = await askToDelete('/n/reading')
    expect(document.querySelector('dialog')?.textContent).toContain(
      'The page and its text are deleted for good.',
    )
    dialogButton('Delete').click()
    await flushPromises()
    expect(context.navigate).toHaveBeenLastCalledWith('/')
  })

  it('counts every page under the one to delete', async () => {
    await askToDelete('/n/maths')
    expect(document.querySelector('dialog')?.textContent).toContain('the 2 pages under it')
    dialogButton('Cancel').click()
  })

  it('keeps the page when the delete is cancelled or fails', async () => {
    const { api } = fakeApi(notebook)
    api.deletePage.mockRejectedValueOnce(new Error('offline'))
    const { context } = await askToDelete('/n/reading', api)
    dialogButton('Cancel').click()
    await flushPromises()
    expect(api.deletePage).not.toHaveBeenCalled()

    await mounted!.wrapper
      .findAll('[role="menuitem"]')
      .find((b) => b.text() === 'Delete page')!
      .trigger('click')
    await flushPromises()
    dialogButton('Delete').click()
    await flushPromises()
    expect(document.body.textContent).toContain('The page couldn’t be deleted.')
    expect(context.navigate).not.toHaveBeenCalled()
  })

  it('drops a page deleted elsewhere while it was being edited', async () => {
    vi.useFakeTimers()
    try {
      const { api, pages } = fakeApi(notebook)
      const { wrapper } = open('/n/reading/edit', api)
      await flushPromises()
      pages.delete('reading')
      await wrapper.find('textarea').setValue('too late')
      await vi.advanceTimersByTimeAsync(1000)
      await nextTick()
      expect(wrapper.text()).toContain('This page doesn’t exist')
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('NotesApp with room for two panes', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 900,
    } as DOMRect)
  })

  it('shows the list beside the page, with an icon to start a new page', async () => {
    const { wrapper } = open('/n/maths')
    await flushPromises()
    expect(wrapper.find('.notes').classes()).toContain('notes--two-pane')
    expect(wrapper.find('.notes-list').exists()).toBe(true)
    expect(wrapper.find('.notes-view h1').text()).toBe('Maths')
    expect(wrapper.find('[aria-label="New page"]').exists()).toBe(true)
    expect(wrapper.find('[aria-label="Back to pages"]').exists()).toBe(false)
    expect(wrapper.find('.amber-tree__row--active').text()).toBe('Maths')
  })

  it('asks to pick a page at the start page', async () => {
    const { wrapper } = open()
    await flushPromises()
    expect(wrapper.text()).toContain('Pick a page')
  })
})
