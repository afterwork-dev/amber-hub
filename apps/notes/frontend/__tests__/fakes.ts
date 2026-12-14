import { vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { AmberConfirmHost, AmberToastHost } from '@amber-hub/ui'
import type { AppContext } from '@amber-hub/app-sdk/frontend'
import type { NewPage, Page, PageChanges, PageSummary } from '../../shared/types'
import type { NotesApi } from '../notesApi'
import NotesApp from '../NotesApp.vue'

export const summary = (
  id: string,
  title: string,
  parentId: string | null = null,
  order = 0,
): PageSummary => ({ id, title, parentId, order, updatedAt: '2026-12-14T10:00:00.000Z' })

export const withBody = (page: PageSummary, body = `About ${page.title}.`): Page => ({
  ...page,
  body,
})

/** An app backend in memory, behind the same calls as the real one. */
export function fakeApi(initial: PageSummary[] = []) {
  const pages = new Map<string, Page>(initial.map((page) => [page.id, withBody(page)]))
  let next = 1
  const api = {
    listPages: vi.fn(async () =>
      [...pages.values()].map((page) => summary(page.id, page.title, page.parentId, page.order)),
    ),
    getPage: vi.fn(async (id: string) => pages.get(id) ?? null),
    createPage: vi.fn(async (input: NewPage) => {
      const page: Page = {
        ...summary(`new-${next++}`, input.title, input.parentId, 99),
        body: input.body ?? '',
      }
      pages.set(page.id, page)
      return page
    }),
    updatePage: vi.fn(async (id: string, changes: PageChanges) => {
      const page = pages.get(id)
      if (!page) return null
      const updated = { ...page, ...changes }
      pages.set(id, updated)
      return updated
    }),
    deletePage: vi.fn(async (id: string) => {
      const doomed = [id]
      for (let index = 0; index < doomed.length; index++) {
        for (const page of pages.values()) {
          if (page.parentId === doomed[index]) doomed.push(page.id)
        }
      }
      doomed.forEach((gone) => pages.delete(gone))
      return doomed
    }),
    uploadPicture: vi.fn(async (file: File) => `/resources/notes/files/${file.name}-id`),
  } satisfies NotesApi
  return { api, pages }
}

/** A Hub that keeps the app's path and tells it about changes, as the real one does. */
export function fakeContext(path = '/') {
  const listeners = new Set<(path: string) => void>()
  const context = {
    appId: 'notes',
    path,
    navigate: vi.fn((next: string) => {
      context.path = next
      listeners.forEach((listener) => listener(next))
    }),
    onPathChange: (listener: (path: string) => void) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
  return context satisfies AppContext
}

export function mountNotes(options: { path?: string; api?: NotesApi } = {}) {
  const context = fakeContext(options.path)
  const api = options.api ?? fakeApi().api
  const wrapper = mount(
    defineComponent({
      render: () =>
        h(AmberToastHost, null, () =>
          h(AmberConfirmHost, null, () => h(NotesApp, { context, api })),
        ),
    }),
    { attachTo: document.body },
  )
  return { wrapper, context, api }
}
