import { callAppApi } from '@amber-hub/app-sdk'
import type { NewPage, Page, PageChanges, PageSummary } from '../shared/types'

/** The app's backend calls, for one app id. */
export function notesApi(appId: string) {
  return {
    async listPages(): Promise<PageSummary[]> {
      return (await callAppApi<{ pages: PageSummary[] }>(appId, 'GET', '/pages')).pages
    },
    /** Null when the page doesn't exist (any more). */
    async getPage(id: string): Promise<Page | null> {
      return (await callAppApi<{ page: Page | null }>(appId, 'GET', '/page', { query: { id } }))
        .page
    },
    async createPage(page: NewPage): Promise<Page> {
      return (await callAppApi<{ page: Page }>(appId, 'POST', '/pages', { body: page })).page
    },
    /** Null when the page doesn't exist (any more). */
    async updatePage(id: string, changes: PageChanges): Promise<Page | null> {
      return (
        await callAppApi<{ page: Page | null }>(appId, 'PUT', '/page', {
          query: { id },
          body: changes,
        })
      ).page
    },
    /** The ids of the page and every page under it. */
    async deletePage(id: string): Promise<string[]> {
      return (await callAppApi<{ deleted: string[] }>(appId, 'DELETE', '/page', { query: { id } }))
        .deleted
    },
  }
}

export type NotesApi = ReturnType<typeof notesApi>
