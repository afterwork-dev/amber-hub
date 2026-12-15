/** One entry of an AmberTree, with the entries nested under it. */
export interface AmberTreeItem {
  /** Unique across the whole tree. */
  id: string
  label: string
  /** A second, muted line, such as where the entry sits in a filtered list. */
  description?: string
  children?: readonly AmberTreeItem[]
}
