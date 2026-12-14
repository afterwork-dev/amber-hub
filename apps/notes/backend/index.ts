import type { AppBackendInit } from '@amber-hub/app-sdk/backend'
import manifest from '../manifest.json'
import { createPage, deletePage, getPage, listPages, updatePage } from './pages'
import { requireId, validateNewPage, validatePageChanges } from './validation'

const init: AppBackendInit = (appManager) => {
  const { storage } = appManager

  appManager.registerRoute('GET', '/status', () => ({
    status: 'ok',
    version: manifest.version,
  }))

  appManager.registerRoute('GET', '/pages', async (context) => ({
    pages: await listPages(storage, context.user),
  }))

  appManager.registerRoute('POST', '/pages', async (context) => ({
    page: await createPage(storage, context.user, validateNewPage(context.body)),
  }))

  // A page that doesn't exist (any more) answers { page: null }, so the app can say so: a
  // thrown error reaches it only as a generic failure.
  appManager.registerRoute('GET', '/page', async (context) => ({
    page: await getPage(storage, context.user, requireId(context.query)),
  }))

  appManager.registerRoute('PUT', '/page', async (context) => ({
    page: await updatePage(
      storage,
      context.user,
      requireId(context.query),
      validatePageChanges(context.body),
    ),
  }))

  appManager.registerRoute('DELETE', '/page', (context) =>
    deletePage(storage, context.user, requireId(context.query)),
  )
}

export default init
