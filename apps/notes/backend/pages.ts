import {
  isAppStorageError,
  type AppStorage,
  type StorableRecord,
  type StoredRecord,
} from '@amber-hub/app-sdk/backend'
import manifest from '../manifest.json'
import {
  pictureIds,
  type NewPage,
  type Page,
  type PageChanges,
  type PageSummary,
} from '../shared/types'
import { reject } from './validation'

/** Page titles and places, without their text, so the list loads quickly however long pages get. */
export const PAGES_COLLECTION = 'pages'
/** One record per page with its Markdown text. */
export const BODIES_COLLECTION = 'page-bodies'

export interface Caller {
  id: string
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

export function toSummary(record: StoredRecord): PageSummary {
  return {
    id: record.id,
    parentId: typeof record.parentId === 'string' ? record.parentId : null,
    title: text(record.title),
    order: typeof record.order === 'number' ? record.order : 0,
    updatedAt: text(record.updatedAt),
  }
}

/** Null when there's no such page, or it's someone else's: neither is the caller's to see. */
async function ownPage(
  storage: AppStorage,
  caller: Caller,
  id: string,
): Promise<StoredRecord | null> {
  const [record] = await storage.query(PAGES_COLLECTION, { id, userId: caller.id })
  return record ?? null
}

async function bodyRecord(
  storage: AppStorage,
  caller: Caller,
  pageId: string,
): Promise<StoredRecord | undefined> {
  const [record] = await storage.query(BODIES_COLLECTION, { userId: caller.id, pageId })
  return record
}

export async function listPages(storage: AppStorage, caller: Caller): Promise<PageSummary[]> {
  const records = await storage.query(PAGES_COLLECTION, { userId: caller.id })
  return records.map(toSummary)
}

export async function getPage(
  storage: AppStorage,
  caller: Caller,
  id: string,
): Promise<Page | null> {
  const page = await ownPage(storage, caller, id)
  if (!page) return null
  const body = await bodyRecord(storage, caller, id)
  return { ...toSummary(page), body: text(body?.body) }
}

/** A new page goes last among its siblings. */
export async function createPage(
  storage: AppStorage,
  caller: Caller,
  input: Required<NewPage>,
): Promise<Page> {
  if (input.parentId !== null && !(await ownPage(storage, caller, input.parentId))) {
    reject('parentId is not one of your pages')
  }
  const siblings = await storage.query(PAGES_COLLECTION, {
    userId: caller.id,
    parentId: input.parentId,
  })
  const order = siblings.reduce((last, sibling) => Math.max(last, toSummary(sibling).order + 1), 0)
  const now = new Date().toISOString()

  const page = await storage.store(PAGES_COLLECTION, {
    userId: caller.id,
    parentId: input.parentId,
    title: input.title,
    order,
    createdAt: now,
    updatedAt: now,
  })
  await storage.store(BODIES_COLLECTION, { userId: caller.id, pageId: page.id, body: input.body })

  return { ...toSummary(page), body: input.body }
}

export async function updatePage(
  storage: AppStorage,
  caller: Caller,
  id: string,
  changes: PageChanges,
): Promise<Page | null> {
  const page = await ownPage(storage, caller, id)
  if (!page) return null

  const existingBody = await bodyRecord(storage, caller, id)
  let body = text(existingBody?.body)
  if (changes.body !== undefined) {
    const record: StorableRecord = { userId: caller.id, pageId: id, body: changes.body }
    if (existingBody) record.id = existingBody.id
    await storage.store(BODIES_COLLECTION, record)
    body = changes.body
  }

  const updated = await storage.store(PAGES_COLLECTION, {
    ...page,
    ...(changes.title !== undefined && { title: changes.title }),
    updatedAt: new Date().toISOString(),
  })

  return { ...toSummary(updated), body }
}

async function removeIfPresent(storage: AppStorage, collection: string, id: string): Promise<void> {
  try {
    await storage.remove(collection, id)
  } catch (error) {
    // Already gone, say from a delete in another tab: that's the outcome we wanted.
    if (!(isAppStorageError(error) && error.errorCode === 'APP_STORAGE_RECORD_NOT_FOUND')) {
      throw error
    }
  }
}

/**
 * Deletes the page and every page under it. The deepest pages go first, so a failure part way
 * leaves a tree without gaps: whatever is left still hangs from a page that exists.
 *
 * Pictures live in the Hub's file storage, which only the frontend reaches, so this returns the
 * ids of the pictures no remaining page shows, for the frontend to delete.
 */
export async function deletePage(
  storage: AppStorage,
  caller: Caller,
  id: string,
): Promise<{ deleted: string[]; pictures: string[] }> {
  const page = await ownPage(storage, caller, id)
  if (!page) return { deleted: [], pictures: [] }

  const all = (await storage.query(PAGES_COLLECTION, { userId: caller.id })).map(toSummary)
  const childrenOf = new Map<string, string[]>()
  for (const entry of all) {
    if (entry.parentId === null) continue
    childrenOf.set(entry.parentId, [...(childrenOf.get(entry.parentId) ?? []), entry.id])
  }
  // Breadth first from the page, so reversing it lists every page after the ones under it.
  const doomed = [id]
  for (let index = 0; index < doomed.length; index++) {
    for (const child of childrenOf.get(doomed[index]!) ?? []) {
      if (!doomed.includes(child)) doomed.push(child)
    }
  }

  // Every text of the caller's, read once: the deleted pages' texts go, and the others tell which
  // pictures a remaining page still shows. (Filters only match equal values, so storage can't
  // be asked for "every page but these".)
  const bodies = await storage.query(BODIES_COLLECTION, { userId: caller.id })
  const doomedBodies = bodies.filter((record) => doomed.includes(String(record.pageId)))
  const keptBodies = bodies.filter((record) => !doomedBodies.includes(record))

  for (const pageId of [...doomed].reverse()) {
    const body = doomedBodies.find((record) => record.pageId === pageId)
    if (body) await removeIfPresent(storage, BODIES_COLLECTION, body.id)
    await removeIfPresent(storage, PAGES_COLLECTION, pageId)
  }

  const picturesIn = (records: StoredRecord[]) =>
    new Set(records.flatMap((record) => pictureIds(manifest.id, text(record.body))))
  const stillShown = picturesIn(keptBodies)
  const pictures = [...picturesIn(doomedBodies)].filter((picture) => !stillShown.has(picture))

  return { deleted: doomed, pictures }
}
