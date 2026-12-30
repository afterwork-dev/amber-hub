import { callAppApi, deleteAppFile, uploadAppFile } from '@amber-hub/app-sdk'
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
    /**
     * Deletes the page and every page under it, and then the pictures only they showed. Returns
     * the ids of the deleted pages.
     */
    async deletePage(id: string): Promise<string[]> {
      const { deleted, pictures } = await callAppApi<{ deleted: string[]; pictures: string[] }>(
        appId,
        'DELETE',
        '/page',
        { query: { id } },
      )
      // A picture left behind only takes up space, so a failure here isn't worth an error.
      await Promise.allSettled(pictures.map((picture) => deleteAppFile(appId, picture)))
      return deleted
    },
    /** Stores a picture and returns the address the Markdown shows it from. */
    async uploadPicture(file: File): Promise<string> {
      return (await uploadAppFile(appId, file)).url
    },
  }
}

export type NotesApi = ReturnType<typeof notesApi>
