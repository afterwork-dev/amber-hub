export type AmberTableKey = string | number

export interface AmberTableColumn<T> {
  // Identifies the column, names its `cell-{key}` slot and is the default field to read.
  key: string
  title: string
  // The cell's display text. Defaults to `row[key]`. Amounts are formatted here, by the app.
  value?: (row: T) => unknown
  // Right-aligned with tabular numbers, header included.
  numeric?: boolean
  // The row's main column, in text-primary. Without one, the first column is the main column.
  main?: boolean
  sortable?: boolean
  // What a sortable column sorts by. Defaults to `row[key]`, so a formatted `value` still sorts
  // by the raw number or date.
  sortValue?: (row: T) => unknown
  // Hides the column below tablet (1024px) or phone (768px) widths.
  hideBelow?: 'tablet' | 'phone'
  // Lets this column's cells wrap onto more lines, so a column of long text such as names gives
  // up width before the table has to scroll. It wraps between words, never inside one, and stays
  // at least 160px wide. The header doesn't wrap, and a numeric column ignores it.
  wrap?: boolean
}

export interface AmberTableSort {
  key: string
  order: 'asc' | 'desc'
}

export interface AmberTableProps<T> {
  columns: readonly AmberTableColumn<T>[]
  rows: readonly T[]
  // A field name or a function that gives each row a stable key.
  rowKey: string | ((row: T) => AmberTableKey)
  caption: string
  hideCaption?: boolean
  // Hover fill on rows; set it when rows open something or are selectable.
  interactive?: boolean
  selectedKeys?: readonly AmberTableKey[]
  loading?: boolean
  error?: string | null
  // Screen-reader label of the row actions column, shown when the `actions` slot is used.
  actionsLabel?: string
  // Footer row values by column key, such as totals.
  footer?: Partial<Record<string, string>> | null
  emptyTitle?: string
  emptyDescription?: string
  loadingLabel?: string
  retryLabel?: string
  // On phones (below 768px), shows each row as a stacked block instead of a row of columns: the
  // main cell on top, then one "label  value" line per other column, so nothing scrolls sideways.
  stackOnPhone?: boolean
}
