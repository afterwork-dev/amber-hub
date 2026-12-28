import type {
  AppManager,
  AppStorage,
  ToolContext,
  ToolDefinition,
} from '@amber-hub/app-sdk/backend'
import {
  BODY_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  type Page,
  type PageChanges,
  type PageSummary,
} from '../shared/types'
import { createPage, getPage, listPages, updatePage } from './pages'
import { InvalidPageError, validateNewPage, validatePageChanges } from './validation'

/**
 * How much of a page's text one read-page call returns. The Hub delivers results of up to 200,000
 * characters of JSON, and a page's text alone can be that long before its escapes are counted.
 */
export const READ_MAX_LENGTH = 50_000

const PAGE_ID = {
  type: 'string',
  minLength: 1,
  description: 'Id of one of your pages (see list-pages).',
}
const TITLE = {
  type: 'string',
  maxLength: TITLE_MAX_LENGTH,
  description: 'Shown above the text, so the text should not repeat it as a heading.',
}
const BODY = {
  type: 'string',
  maxLength: BODY_MAX_LENGTH,
  description:
    'Markdown: CommonMark plus tables, ~~strikethrough~~ and "- [ ]" tasks. HTML shows as plain ' +
    'text. Link to another page with [its title](/apps/notes/n/<page id>).',
}

/** What a change answers with: the page without its text, which the client just sent. */
function toSummary({ id, parentId, title, order, updatedAt }: Page): PageSummary {
  return { id, parentId, title, order, updatedAt }
}

function found(page: Page | null): Page {
  if (!page) throw new InvalidPageError('There is no page with this id. list-pages has the ids.')
  return page
}

/** The text from `offset` on, up to a line break where it has to stop early. */
function readFrom(body: string, offset: number): { body: string; nextOffset?: number } {
  const limit = offset + READ_MAX_LENGTH
  if (body.length <= limit) return { body: body.slice(offset) }
  const lineBreak = body.lastIndexOf('\n', limit - 1)
  const end = lineBreak > offset ? lineBreak + 1 : limit
  return { body: body.slice(offset, end), nextOffset: end }
}

function replaceOnce(body: string, oldText: string, newText: string): string {
  const start = body.indexOf(oldText)
  if (start === -1) {
    throw new InvalidPageError('oldText is not in the page. read-page returns its current text.')
  }
  if (body.indexOf(oldText, start + 1) !== -1) {
    throw new InvalidPageError(
      'oldText is in the page more than once. Include more of the text around it.',
    )
  }
  return body.slice(0, start) + newText + body.slice(start + oldText.length)
}

/** Input the client can correct comes back as a message; a thrown error reaches it only as "failed". */
async function answer<T>(work: () => Promise<T>): Promise<T | { error: string }> {
  try {
    return await work()
  } catch (error) {
    if (error instanceof InvalidPageError) return { error: error.message }
    throw error
  }
}

type Change<TInput> = (context: ToolContext<TInput>) => Promise<Page>

/**
 * Runs each user's changes one after another. Clients send several calls at once, and two edits
 * of the same page would otherwise both start from the same text, the later one undoing the other.
 */
function changesInTurn() {
  const lastOf = new Map<string, Promise<unknown>>()
  return <TInput>(change: Change<TInput>) =>
    (context: ToolContext<TInput>) => {
      const run = () => answer(async () => ({ page: toSummary(await change(context)) }))
      const result = (lastOf.get(context.user.id) ?? Promise.resolve()).then(run, run)
      lastOf.set(context.user.id, result)
      return result
    }
}

type ChangeHandler = ReturnType<typeof changesInTurn>

function listPagesTool(storage: AppStorage): ToolDefinition {
  return {
    name: 'list-pages',
    description:
      'Lists all your Notes pages without their text: id, title, parentId (the page it sits ' +
      'under, null at the top level), order among its siblings and when it last changed. ' +
      'Call this first to find the ids the other tools need.',
    inputSchema: { type: 'object', additionalProperties: false },
    annotations: { readOnlyHint: true },
    handler: async (context) => ({ pages: await listPages(storage, context.user) }),
  }
}

function readPageTool(storage: AppStorage): ToolDefinition<{ id: string; offset?: number }> {
  return {
    name: 'read-page',
    description:
      'Returns one of your Notes pages with its Markdown text as body. A long text comes in ' +
      'parts: when the result has nextOffset, call again with it as offset for the next part.',
    inputSchema: {
      type: 'object',
      properties: {
        id: PAGE_ID,
        offset: {
          type: 'integer',
          minimum: 0,
          description: 'Where in the text to start, from a previous nextOffset. Defaults to 0.',
        },
      },
      required: ['id'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
    handler: ({ user, input }) =>
      answer(async () => {
        const page = found(await getPage(storage, user, input.id))
        const { body, nextOffset } = readFrom(page.body, input.offset ?? 0)
        return { page: { ...page, body }, ...(nextOffset !== undefined && { nextOffset }) }
      }),
  }
}

function addPageTool(
  storage: AppStorage,
  change: ChangeHandler,
): ToolDefinition<{ title: string; body?: string; parentId?: string }> {
  return {
    name: 'add-page',
    description:
      'Adds a page to your Notes, last among its siblings, and returns its id. To build a tree, ' +
      'add the parent first and pass its id as parentId; add siblings in the order they should ' +
      'appear. Useful for bringing documents over from elsewhere, one page per document.',
    inputSchema: {
      type: 'object',
      properties: {
        title: TITLE,
        body: BODY,
        parentId: { ...PAGE_ID, description: 'The page to put it under. Top level if left out.' },
      },
      required: ['title'],
      additionalProperties: false,
    },
    annotations: { destructiveHint: false },
    handler: change(({ user, input }) => createPage(storage, user, validateNewPage(input))),
  }
}

function updatePageTool(
  storage: AppStorage,
  change: ChangeHandler,
): ToolDefinition<{ id: string } & PageChanges> {
  return {
    name: 'update-page',
    description:
      'Changes the title of one of your Notes pages, replaces its whole text, or both. What you ' +
      'leave out stays. The previous text is not kept, so to change part of a text use edit-page, ' +
      'and keep the picture links (![...](...)) a new text should still show.',
    inputSchema: {
      type: 'object',
      properties: { id: PAGE_ID, title: TITLE, body: BODY },
      required: ['id'],
      additionalProperties: false,
    },
    annotations: { destructiveHint: true },
    handler: change(async ({ user, input: { id, ...changes } }) =>
      found(await updatePage(storage, user, id, validatePageChanges(changes))),
    ),
  }
}

function editPageTool(
  storage: AppStorage,
  change: ChangeHandler,
): ToolDefinition<{ id: string; oldText: string; newText: string }> {
  return {
    name: 'edit-page',
    description:
      'Changes part of the text of one of your Notes pages: replaces oldText with newText and ' +
      'leaves the rest as it is. To add text, repeat the text next to it in newText.',
    inputSchema: {
      type: 'object',
      properties: {
        id: PAGE_ID,
        oldText: {
          type: 'string',
          minLength: 1,
          description: 'Copied exactly from read-page. It must be in the text exactly once.',
        },
        newText: { type: 'string', description: 'What to put in its place. Empty removes it.' },
      },
      required: ['id', 'oldText', 'newText'],
      additionalProperties: false,
    },
    annotations: { destructiveHint: true },
    handler: change(async ({ user, input: { id, oldText, newText } }) => {
      const page = found(await getPage(storage, user, id))
      const body = replaceOnce(page.body, oldText, newText)
      return found(await updatePage(storage, user, id, validatePageChanges({ body })))
    }),
  }
}

export function registerTools(appManager: AppManager): void {
  const { storage } = appManager
  const change = changesInTurn()
  appManager.registerTool(listPagesTool(storage))
  appManager.registerTool(readPageTool(storage))
  appManager.registerTool(addPageTool(storage, change))
  appManager.registerTool(updatePageTool(storage, change))
  appManager.registerTool(editPageTool(storage, change))
}
