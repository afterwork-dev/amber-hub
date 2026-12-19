import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mount, unmount } from '../entry'
import { fakeContext } from './fakes'

let container: HTMLDivElement
let root: ShadowRoot

beforeEach(() => {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = container.attachShadow({ mode: 'open' })
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify({ success: true, data: { pages: [] } }))),
  )
})

afterEach(() => {
  unmount(root)
  container.remove()
  vi.unstubAllGlobals()
})

describe('Notes frontend entry', () => {
  it('renders the app into the ShadowRoot, its styles inside it', async () => {
    const headStyles = document.head.querySelectorAll('style').length
    mount(root, fakeContext())
    await flushPromises()

    expect(root.querySelector('h1')?.textContent).toBe('Notes')
    expect(root.textContent).toContain('No pages yet')
    expect(root.querySelectorAll('style')).toHaveLength(1)
    expect(root.querySelector('style')?.textContent).toContain('.notes-list')
    expect(document.head.querySelectorAll('style').length).toBe(headStyles)
    expect(fetch).toHaveBeenCalledWith('/app-api/notes/pages', expect.anything())
  })

  it('leaves the ShadowRoot empty on unmount, and can mount again', async () => {
    mount(root, fakeContext())
    unmount(root)
    expect(root.childNodes).toHaveLength(0)
    mount(root, fakeContext())
    await flushPromises()
    expect(root.querySelector('h1')?.textContent).toBe('Notes')
  })
})
