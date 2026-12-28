import type { AmberTreeItem } from '@amber-hub/ui'
import { UNTITLED, type PageSummary } from '../shared/types'

export function pageTitle(page: Pick<PageSummary, 'title'>): string {
  return page.title === '' ? UNTITLED : page.title
}

function byOrder(a: PageSummary, b: PageSummary): number {
  return a.order - b.order || pageTitle(a).localeCompare(pageTitle(b))
}

function childrenByParent(pages: readonly PageSummary[]): Map<string | null, PageSummary[]> {
  const ids = new Set(pages.map((page) => page.id))
  const children = new Map<string | null, PageSummary[]>()
  for (const page of pages) {
    // A page whose parent is gone (a delete cut short, say) shows at the top level.
    const parent = page.parentId !== null && ids.has(page.parentId) ? page.parentId : null
    children.set(parent, [...(children.get(parent) ?? []), page])
  }
  for (const list of children.values()) list.sort(byOrder)
  return children
}

/** The pages as a tree, siblings in their order. */
export function buildTree(pages: readonly PageSummary[]): AmberTreeItem[] {
  const children = childrenByParent(pages)
  const seen = new Set<string>()
  const build = (parent: string | null): AmberTreeItem[] =>
    (children.get(parent) ?? [])
      .filter((page) => !seen.has(page.id) && seen.add(page.id))
      .map((page) => {
        const nested = build(page.id)
        return {
          id: page.id,
          label: pageTitle(page),
          ...(nested.length > 0 && { children: nested }),
        }
      })
  return build(null)
}

/** The pages above this one, the top level first. */
export function ancestorsOf(pages: readonly PageSummary[], id: string): PageSummary[] {
  const byId = new Map(pages.map((page) => [page.id, page]))
  const ancestors: PageSummary[] = []
  let parentId = byId.get(id)?.parentId ?? null
  while (
    parentId !== null &&
    parentId !== id &&
    byId.has(parentId) &&
    !ancestors.some((a) => a.id === parentId)
  ) {
    const parent = byId.get(parentId)!
    ancestors.unshift(parent)
    parentId = parent.parentId
  }
  return ancestors
}

/** Every page under this one, at any depth. */
export function descendantsOf(pages: readonly PageSummary[], id: string): PageSummary[] {
  const children = childrenByParent(pages)
  const found: PageSummary[] = []
  const queue = [id]
  while (queue.length > 0) {
    for (const child of children.get(queue.shift()!) ?? []) {
      if (child.id === id || found.includes(child)) continue
      found.push(child)
      queue.push(child.id)
    }
  }
  return found
}

/** Lower case, without accents, so "Etude" finds "Étude". */
function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase()
}

/**
 * The pages whose title holds every word of the query, as a flat list in tree order. Each says
 * where it sits, since the tree around it is gone.
 */
export function filterPages(pages: readonly PageSummary[], query: string): AmberTreeItem[] {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const inTreeOrder: PageSummary[] = []
  const children = childrenByParent(pages)
  const walk = (parent: string | null) => {
    for (const page of children.get(parent) ?? []) {
      if (inTreeOrder.includes(page)) continue
      inTreeOrder.push(page)
      walk(page.id)
    }
  }
  walk(null)
  return inTreeOrder
    .filter((page) => {
      const title = fold(pageTitle(page))
      return words.every((word) => title.includes(word))
    })
    .map((page) => {
      const path = ancestorsOf(pages, page.id).map(pageTitle).join(' / ')
      return { id: page.id, label: pageTitle(page), ...(path && { description: path }) }
    })
}
