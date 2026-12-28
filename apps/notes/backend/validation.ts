import { BODY_MAX_LENGTH, TITLE_MAX_LENGTH, type NewPage, type PageChanges } from '../shared/types'

export class InvalidPageError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'InvalidPageError'
  }
}

export function reject(reason: string): never {
  throw new InvalidPageError(`invalid page: ${reason}`)
}

function requireObject(body: unknown, allowed: readonly string[]): Record<string, unknown> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    reject('the request body must be an object')
  }
  const unknown = Object.keys(body).filter((key) => !allowed.includes(key))
  if (unknown.length > 0) reject(`unknown fields: ${unknown.join(', ')}`)
  return body as Record<string, unknown>
}

/** Titles may be empty (the page shows as "Untitled"); surrounding spaces are dropped. */
function title(value: unknown): string {
  if (typeof value !== 'string') reject('title must be text')
  const trimmed = value.trim()
  if (trimmed.length > TITLE_MAX_LENGTH) {
    reject(`title must be at most ${TITLE_MAX_LENGTH} characters`)
  }
  return trimmed
}

/** The text is kept exactly as written. */
function body(value: unknown): string {
  if (typeof value !== 'string') reject('body must be text')
  if (value.length > BODY_MAX_LENGTH) reject(`body must be at most ${BODY_MAX_LENGTH} characters`)
  return value
}

export function validateNewPage(input: unknown): Required<NewPage> {
  const fields = requireObject(input, ['parentId', 'title', 'body'])
  const parentId = fields.parentId ?? null
  if (parentId !== null && (typeof parentId !== 'string' || parentId === '')) {
    reject('parentId must be a page id or null')
  }
  return {
    parentId,
    title: title(fields.title ?? ''),
    body: body(fields.body ?? ''),
  }
}

export function validatePageChanges(input: unknown): PageChanges {
  const fields = requireObject(input, ['title', 'body'])
  const changes: PageChanges = {}
  if (fields.title !== undefined) changes.title = title(fields.title)
  if (fields.body !== undefined) changes.body = body(fields.body)
  if (Object.keys(changes).length === 0) reject('nothing to change: send title, body or both')
  return changes
}

export function requireId(query: Record<string, string>): string {
  const id = query.id
  if (typeof id !== 'string' || id.trim() === '') reject('id must name a page')
  return id
}
