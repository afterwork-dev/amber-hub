<template>
  <amber-page-header :title="name">
    <template #leading>
      <amber-icon-button :icon="ArrowLeft" ariaLabel="Back to assets" @click="emit('back')" />
    </template>

    <template #actions>
      <amber-menu>
        <template #trigger="{ props: trigger }">
          <amber-icon-button v-bind="trigger" :icon="EllipsisVertical" ariaLabel="Asset actions" />
        </template>

        <amber-menu-item destructive :icon="Trash2" @select="emit('delete-asset')">
          Delete asset
        </amber-menu-item>
      </amber-menu>
    </template>
  </amber-page-header>

  <div ref="list" tabindex="-1" class="investment-income-scroll amber-pb-6">
    <amber-table
      :columns="columns"
      :rows="transactions"
      row-key="id"
      caption="Transactions"
      hide-caption
      empty-title="No transactions yet"
      empty-description="Payouts you record for this asset appear here."
    >
      <template #actions="{ row }">
        <amber-menu>
          <template #trigger="{ props: trigger }">
            <amber-icon-button
              v-bind="trigger"
              :icon="EllipsisVertical"
              size="sm"
              :ariaLabel="actionsLabel(row)"
            />
          </template>

          <amber-menu-item destructive :icon="Trash2" @select="emit('delete-transaction', row.id)">
            Delete
          </amber-menu-item>
        </amber-menu>
      </template>
    </amber-table>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import {
  AmberIconButton,
  AmberMenu,
  AmberMenuItem,
  AmberPageHeader,
  AmberTable,
  type AmberTableColumn,
} from '@amber-hub/ui'
import { ArrowLeft, EllipsisVertical, Trash2 } from '@amber-hub/ui/icons'
import type { InvestmentIncomeEntry } from '../shared/types'
import { formatEur, formatPayoutDate } from './formatEntry'

defineProps<{
  name: string
  transactions: InvestmentIncomeEntry[]
}>()

const emit = defineEmits<{
  back: []
  'delete-transaction': [entryId: string]
  'delete-asset': []
}>()

// The rows arrive newest first (compareEntries), so the table doesn't sort them itself.
const columns: AmberTableColumn<InvestmentIncomeEntry>[] = [
  { key: 'payoutDate', title: 'Payout date', value: (row) => formatPayoutDate(row.payoutDate) },
  {
    key: 'amountCents',
    title: 'Amount',
    numeric: true,
    value: (row) => formatEur(row.amountCents),
  },
]

const list = ref<HTMLElement | null>(null)

function actionsLabel(transaction: InvestmentIncomeEntry): string {
  return `Actions for ${formatPayoutDate(transaction.payoutDate)}, ${formatEur(transaction.amountCents)}`
}

/**
 * A deleted row takes its menu trigger with it, so the shell puts focus back here rather than
 * letting it fall to the page.
 */
function focusList(): void {
  list.value?.focus()
}

defineExpose({ focusList })
</script>
