<template>
  <div class="networth-dashboard">
    <AmberLoadingState v-if="loading" label="Loading your net worth…" />

    <div v-else-if="error" class="amber-flex amber-flex-column amber-items-start amber-gap-2">
      <AmberStatusMessage variant="error">{{ error }}</AmberStatusMessage>
      <AmberButton variant="ghost" size="sm" @click="emit('retry')">Try again</AmberButton>
    </div>

    <AmberEmptyState
      v-else-if="!latest"
      :icon="ChartLine"
      title="No months recorded yet"
      description="Select “New” to record your first month."
    />

    <div v-else class="amber-grid">
      <summary-chart :summary="latest" class="amber-col-span-6 amber-col-span-tablet-12" />
      <assets-chart
        :month="latest.month"
        :totals="latestCategories"
        class="amber-col-span-6 amber-col-span-tablet-12"
      />
      <networth-trend-chart :summaries="summaries" class="amber-col-span-12" />
      <months-table
        :summaries="summaries"
        class="amber-col-span-12"
        @select="emit('select', $event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { AmberButton, AmberEmptyState, AmberLoadingState, AmberStatusMessage } from '@amber-hub/ui'
import { ChartLine } from '@amber-hub/ui/icons'
import type { NetworthEntry } from '../shared/types'
import AssetsChart from './AssetsChart.vue'
import MonthsTable from './MonthsTable.vue'
import NetworthTrendChart from './NetworthTrendChart.vue'
import SummaryChart from './SummaryChart.vue'
import { categoryTotals, entriesOf, summarizeMonths } from './monthSummary'

const props = defineProps<{
  entries: NetworthEntry[]
  loading: boolean
  error?: string | null
}>()

const emit = defineEmits<{ retry: []; select: [month: string] }>()

const summaries = computed(() => summarizeMonths(props.entries))
const latest = computed(() => summaries.value[0])
const latestCategories = computed(() =>
  latest.value ? categoryTotals(entriesOf(props.entries, latest.value.month)) : [],
)
</script>
