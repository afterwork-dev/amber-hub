<template>
  <div class="amber-pb-6">
    <amber-loading-state v-if="loading" label="Loading your assets…" />

    <amber-status-message v-else-if="error" variant="error">
      <p class="amber-m-0">{{ error }}</p>
      <amber-button variant="ghost" size="sm" class="amber-mt-2" @click="emit('retry')">
        Try again
      </amber-button>
    </amber-status-message>

    <amber-empty-state
      v-else-if="summaries.length === 0"
      :icon="Coins"
      title="No assets yet"
      description="Select “New Asset” to add your first asset."
    />

    <div v-else class="amber-flex amber-flex-column amber-gap-8">
      <ul class="amber-grid investment-income-card-list" aria-label="Assets">
        <li
          v-for="summary in summaries"
          :key="summary.assetId"
          class="amber-col-span-3 amber-col-span-tablet-6 amber-col-span-phone-12"
        >
          <amber-card interactive class="investment-income-card">
            <template #title>
              <h2 class="amber-type-body amber-m-0 investment-income-card-name">
                <button
                  type="button"
                  class="amber-card__link"
                  :aria-describedby="`total-${summary.assetId}`"
                  @click="emit('select', summary.assetId)"
                >
                  {{ summary.name }}
                </button>
              </h2>
            </template>
            <p
              :id="`total-${summary.assetId}`"
              class="amber-type-subheading amber-text-primary amber-m-0 investment-income-card-total"
            >
              {{ formatEur(summary.totalCents) }}
            </p>
          </amber-card>
        </li>
      </ul>

      <!-- Whatever belongs below the cards, shown only once they are. -->
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  AmberButton,
  AmberCard,
  AmberEmptyState,
  AmberLoadingState,
  AmberStatusMessage,
} from '@amber-hub/ui'
import { Coins } from '@amber-hub/ui/icons'
import type { AssetIncomeSummary } from './assetIncome'
import { formatEur } from './formatEntry'

defineProps<{
  summaries: AssetIncomeSummary[]
  loading: boolean
  error?: string | null
}>()

const emit = defineEmits<{ retry: []; select: [assetId: string] }>()
</script>
