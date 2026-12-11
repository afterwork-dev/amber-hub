<script setup lang="ts" generic="T">
import { computed, useSlots } from 'vue'
import { ChevronDown, ChevronUp, Inbox } from '../icons'
import AmberButton from './AmberButton.vue'
import AmberEmptyState from './AmberEmptyState.vue'
import AmberSkeleton from './AmberSkeleton.vue'
import AmberSpinner from './AmberSpinner.vue'
import AmberStatusMessage from './AmberStatusMessage.vue'
import type { AmberTableColumn, AmberTableKey, AmberTableProps, AmberTableSort } from './tableTypes'

const props = withDefaults(defineProps<AmberTableProps<T>>(), {
  hideCaption: false,
  interactive: false,
  selectedKeys: () => [],
  loading: false,
  error: null,
  actionsLabel: 'Actions',
  footer: null,
  emptyTitle: 'No entries yet',
  emptyDescription: undefined,
  loadingLabel: 'Loading',
  retryLabel: 'Try again',
  stackOnPhone: false,
})

// One column is sorted at a time. Works without a binding; bind `v-model:sort` to set or read it.
const sort = defineModel<AmberTableSort | null>('sort', { default: null })

const emit = defineEmits<{ retry: [] }>()

defineSlots<
  {
    [key: `cell-${string}`]: (props: { row: T; value: unknown }) => unknown
  } & {
    actions?: (props: { row: T }) => unknown
    empty?: () => unknown
  }
>()

const slots = useSlots()

const SKELETON_ROWS = 5

const hasActions = computed(() => Boolean(slots.actions))
const columnCount = computed(() => props.columns.length + (hasActions.value ? 1 : 0))
const mainKey = computed(
  () => (props.columns.find((column) => column.main) ?? props.columns[0])?.key,
)

const state = computed(() => {
  if (props.error) return 'error'
  if (props.rows.length === 0) return props.loading ? 'loading' : 'empty'
  return 'rows'
})
const refreshing = computed(() => props.loading && state.value === 'rows')

function field(row: T, key: string): unknown {
  return (row as Record<string, unknown>)[key]
}

function keyOf(row: T): AmberTableKey {
  return typeof props.rowKey === 'function'
    ? props.rowKey(row)
    : (field(row, props.rowKey) as AmberTableKey)
}

function cellValue(column: AmberTableColumn<T>, row: T): unknown {
  return column.value ? column.value(row) : field(row, column.key)
}

function display(value: unknown): string {
  return value === null || value === undefined ? '' : String(value)
}

function compare(a: unknown, b: unknown): number {
  const aMissing = a === null || a === undefined || a === ''
  const bMissing = b === null || b === undefined || b === ''
  if (aMissing || bMissing) return aMissing === bMissing ? 0 : aMissing ? 1 : -1
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime()
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' })
}

const sortedRows = computed(() => {
  const current = sort.value
  const column = current && props.columns.find((candidate) => candidate.key === current.key)
  if (!current || !column?.sortable) return props.rows
  const valueOf = column.sortValue ?? ((row: T) => field(row, column.key))
  const direction = current.order === 'asc' ? 1 : -1
  // Missing values stay last in both directions.
  return [...props.rows].sort((a, b) => {
    const aValue = valueOf(a)
    const bValue = valueOf(b)
    const aMissing = aValue === null || aValue === undefined || aValue === ''
    const bMissing = bValue === null || bValue === undefined || bValue === ''
    if (aMissing || bMissing) return compare(aValue, bValue)
    return compare(aValue, bValue) * direction
  })
})

const selected = computed(() => new Set(props.selectedKeys))

function sortOrder(column: AmberTableColumn<T>): 'asc' | 'desc' | null {
  return sort.value?.key === column.key ? sort.value.order : null
}

function ariaSort(column: AmberTableColumn<T>) {
  const order = sortOrder(column)
  if (!column.sortable || !order) return undefined
  return order === 'asc' ? 'ascending' : 'descending'
}

function toggleSort(column: AmberTableColumn<T>) {
  sort.value = { key: column.key, order: sortOrder(column) === 'asc' ? 'desc' : 'asc' }
}

// A cell with nothing to show; a stacked row leaves out its line rather than show a bare label.
function isEmptyCell(column: AmberTableColumn<T>, row: T): boolean {
  return !slots[`cell-${column.key}`] && display(cellValue(column, row)) === ''
}

function columnClasses(column: AmberTableColumn<T>) {
  return {
    'amber-table__cell--numeric': column.numeric,
    'amber-table__cell--main': column.key === mainKey.value,
    [`amber-table__cell--hide-${column.hideBelow}`]: Boolean(column.hideBelow),
    'amber-table__cell--wrap': column.wrap && !column.numeric,
  }
}
</script>

<template>
  <div
    class="amber-table"
    :class="{ 'amber-table--interactive': interactive, 'amber-table--stack-phone': stackOnPhone }"
  >
    <table class="amber-table__table">
      <caption
        class="amber-table__caption"
        :class="{ 'amber-table__caption--hidden': hideCaption }"
      >
        {{
          caption
        }}
      </caption>
      <thead>
        <tr>
          <th
            v-for="(column, index) in columns"
            :key="column.key"
            scope="col"
            class="amber-table__header"
            :class="columnClasses(column)"
            :aria-sort="ariaSort(column)"
          >
            <button
              v-if="column.sortable"
              type="button"
              class="amber-table__sort"
              :class="{ 'amber-table__sort--active': sortOrder(column) }"
              @click="toggleSort(column)"
            >
              <span>{{ column.title }}</span>
              <component
                :is="sortOrder(column) === 'asc' ? ChevronUp : ChevronDown"
                class="amber-table__sort-icon"
                aria-hidden="true"
                :size="16"
              />
            </button>
            <template v-else>{{ column.title }}</template>
            <AmberSpinner
              v-if="refreshing && !hasActions && index === columns.length - 1"
              class="amber-table__refresh"
              :size="16"
              :label="loadingLabel"
            />
          </th>
          <th
            v-if="hasActions"
            scope="col"
            class="amber-table__header amber-table__header--actions"
          >
            <span class="amber-table__visually-hidden">{{ actionsLabel }}</span>
            <AmberSpinner
              v-if="refreshing"
              class="amber-table__refresh"
              :size="16"
              :label="loadingLabel"
            />
          </th>
        </tr>
      </thead>

      <tbody v-if="state === 'rows'">
        <tr
          v-for="row in sortedRows"
          :key="keyOf(row)"
          class="amber-table__row"
          :class="{ 'amber-table__row--selected': selected.has(keyOf(row)) }"
        >
          <td
            v-for="column in columns"
            :key="column.key"
            class="amber-table__cell"
            :class="[
              columnClasses(column),
              { 'amber-table__cell--empty': isEmptyCell(column, row) },
            ]"
            :data-label="column.title"
          >
            <slot :name="`cell-${column.key}`" :row="row" :value="cellValue(column, row)">
              {{ display(cellValue(column, row)) }}
            </slot>
          </td>
          <td v-if="hasActions" class="amber-table__cell amber-table__cell--actions">
            <div class="amber-table__actions"><slot name="actions" :row="row" /></div>
          </td>
        </tr>
      </tbody>
      <tbody v-else class="amber-table__state-body">
        <tr>
          <td class="amber-table__state" :colspan="columnCount">
            <!-- Pinned to the visible width, so it stays in view when the columns scroll. -->
            <div class="amber-table__state-content">
              <div v-if="state === 'error'" class="amber-table__error">
                <AmberStatusMessage variant="error">{{ error }}</AmberStatusMessage>
                <AmberButton variant="ghost" size="sm" @click="emit('retry')">
                  {{ retryLabel }}
                </AmberButton>
              </div>
              <AmberSkeleton v-else-if="state === 'loading'" :label="loadingLabel">
                <div v-for="index in SKELETON_ROWS" :key="index" class="amber-table__skeleton-row">
                  <div class="amber-skeleton__line" :style="{ width: `${90 - index * 8}%` }" />
                </div>
              </AmberSkeleton>
              <slot v-else name="empty">
                <AmberEmptyState
                  :icon="Inbox"
                  :title="emptyTitle"
                  :description="emptyDescription"
                />
              </slot>
            </div>
          </td>
        </tr>
      </tbody>

      <tfoot v-if="footer && state === 'rows'">
        <tr class="amber-table__footer">
          <td
            v-for="column in columns"
            :key="column.key"
            class="amber-table__cell"
            :class="columnClasses(column)"
          >
            {{ footer[column.key] ?? '' }}
          </td>
          <td v-if="hasActions" class="amber-table__cell amber-table__cell--actions" />
        </tr>
      </tfoot>
    </table>
  </div>
</template>
