<template>
  <AmberTable caption="All months" :columns="columns" :rows="summaries" row-key="month" interactive>
    <template #cell-month="{ row }">
      <button
        type="button"
        class="amber-table__row-link"
        :aria-label="`Edit ${formatMonth(row.month)}`"
        @click="emit('select', row.month)"
      >
        {{ formatMonth(row.month) }}
      </button>
    </template>
  </AmberTable>
</template>

<script setup lang="ts">
import { AmberTable, type AmberTableColumn } from '@amber-hub/ui'
import { formatEur } from './formatEur'
import { formatMonth } from './monthLabel'
import type { MonthSummary } from './monthSummary'

defineProps<{ summaries: MonthSummary[] }>()

const emit = defineEmits<{ select: [month: string] }>()

// On phones only Month and Net worth fit side by side, so assets and liabilities give way there
// rather than make the table scroll sideways. The month itself still has them all.
const columns: AmberTableColumn<MonthSummary>[] = [
  { key: 'month', title: 'Month', main: true },
  {
    key: 'assetsCents',
    title: 'Assets',
    value: (summary) => formatEur(summary.assetsCents),
    numeric: true,
    hideBelow: 'phone',
  },
  {
    key: 'liabilitiesCents',
    title: 'Liabilities',
    value: (summary) => formatEur(summary.liabilitiesCents),
    numeric: true,
    hideBelow: 'phone',
  },
  {
    key: 'networthCents',
    title: 'Net worth',
    value: (summary) => formatEur(summary.networthCents),
    numeric: true,
  },
]
</script>
