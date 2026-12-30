/** A page as the list shows it: everything but the text. */
export interface PageSummary {
  id: string
  /** The page it sits under, or null at the top level. */
  parentId: string | null
  title: string
  /** Position among its siblings, lowest first. */
  order: number
  /** ISO date-time of the last change to its title or text. */
  updatedAt: string
}

/** A page with its Markdown text. */
export interface Page extends PageSummary {
  body: string
}

export interface NewPage {
  parentId: string | null
  title: string
  body?: string
}

export interface PageChanges {
  title?: string
  body?: string
}

export const TITLE_MAX_LENGTH = 200

/**
 * The Hub accepts app requests of up to 1 MiB. 200,000 characters stays under that even when
 * every one of them takes three bytes, so a long page always saves.
 */
export const BODY_MAX_LENGTH = 200_000

/** What an untitled page shows in place of its title. */
export const UNTITLED = 'Untitled'

/**
 * The ids of the pictures a page's text shows, stored with the app's file storage. Matches
 * `/resources/{appId}/files/{id}`, the address uploadAppFile gives them.
 */
export function pictureIds(appId: string, body: string): string[] {
  const pattern = new RegExp(`/resources/${appId}/files/([0-9a-fA-F]{24})`, 'g')
  return [...new Set([...body.matchAll(pattern)].map((match) => match[1]!))]
}
