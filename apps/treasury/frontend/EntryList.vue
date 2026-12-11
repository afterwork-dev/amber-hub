<template>
  <div class="treasury-entries amber-flex amber-flex-column amber-gap-4">
    <div>
      <AmberSegmentedControl
        v-model="activeCategory"
        class="treasury-filter"
        :items="filterItems"
        aria-label="Filter entries by category"
        :disabled="loading || Boolean(error)"
        select-on-phone
      />
    </div>

    <AmberTable
      class="treasury-table"
      :columns="columns"
      :rows="visibleEntries"
      row-key="id"
      caption="Treasury entries"
      hide-caption
      stack-on-phone
      :loading="loading"
      :error="error"
      loading-label="Loading your entries"
      empty-title="No entries yet"
      empty-description="Select “New” to record the first piece of your treasury."
      @retry="emit('retry')"
    >
      <template #cell-name="{ row }">
        <span class="amber-inline-flex amber-items-start amber-gap-2">
          <span
            v-if="formatEntryCategoryEmoji(row.categoryId)"
            role="img"
            :aria-label="formatEntryCategory(row.categoryId)"
            >{{ formatEntryCategoryEmoji(row.categoryId) }}</span
          ><span>{{ row.name }}</span>
        </span>
      </template>

      <template v-if="entries.length > 0" #empty>
        <AmberEmptyState :icon="Inbox" title="Nothing in this category">
          <template #action>
            <AmberButton variant="ghost" @click="activeCategory = ALL"
              >Show all entries</AmberButton
            >
          </template>
        </AmberEmptyState>
      </template>
    </AmberTable>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  AmberButton,
  AmberEmptyState,
  AmberSegmentedControl,
  AmberTable,
  type AmberSegmentedItem,
  type AmberTableColumn,
} from '@amber-hub/ui'
import { Inbox } from '@amber-hub/ui/icons'
import { ENTRY_CATEGORIES } from '../shared/entry-categories'
import type { TreasuryEntry } from '../shared/types'
import {
  formatEntryCategory,
  formatEntryCategoryEmoji,
  formatEur,
  formatLocation,
  formatPurchaseDate,
} from './formatEntry'

const props = defineProps<{
  entries: TreasuryEntry[]
  loading: boolean
  error?: string | null
}>()

const emit = defineEmits<{ retry: [] }>()

const ALL = 'all'

const filterItems: AmberSegmentedItem<string>[] = [
  { value: ALL, label: 'All' },
  ...ENTRY_CATEGORIES.map((category) => ({ value: category.id, label: category.name })),
]

const activeCategory = ref(ALL)

const visibleEntries = computed(() =>
  activeCategory.value === ALL
    ? props.entries
    : props.entries.filter((entry) => entry.categoryId === activeCategory.value),
)

const columns: AmberTableColumn<TreasuryEntry>[] = [
  { key: 'name', title: 'Name', main: true, wrap: true },
  { key: 'serialNo', title: 'Serial No', value: (entry) => entry.serialNo ?? '' },
  {
    key: 'purchaseDate',
    title: 'Purchase Date',
    value: (entry) => formatPurchaseDate(entry.purchaseDate),
  },
  {
    key: 'purchaseValue',
    title: 'Purchase Value',
    numeric: true,
    value: (entry) => formatEur(entry.purchaseValueCents),
  },
  { key: 'location', title: 'Location', value: (entry) => formatLocation(entry.locationId) },
]
</script>
