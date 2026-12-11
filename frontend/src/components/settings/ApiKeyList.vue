<template>
  <AmberTable
    :columns="columns"
    :rows="apiKeys"
    row-key="id"
    caption="API keys"
    hide-caption
    stack-on-phone
    :loading="loading"
    :error="error"
    loading-label="Loading your API keys"
    actions-label="Key actions"
    empty-title="No API keys yet"
    empty-description="Select “New” to create your first API key."
    @retry="emit('retry')"
  >
    <template v-for="key in DIMMED_COLUMNS" :key="key" #[`cell-${key}`]="{ row, value }">
      <span :class="{ 'amber-text-muted': isExpired(row) }">{{ value }}</span>
    </template>

    <template #cell-status="{ row }">
      <AmberBadge v-if="isExpired(row)" status="info">Expired</AmberBadge>
      <AmberBadge v-else status="success">Active</AmberBadge>
    </template>

    <template #actions="{ row }">
      <AmberIconButton
        :icon="Trash2"
        :ariaLabel="`Delete key ${formatApiKeyDescription(row.description)}`"
        size="sm"
        @click="emit('delete', row)"
      />
    </template>
  </AmberTable>
</template>

<script setup lang="ts">
import { AmberBadge, AmberIconButton, AmberTable, type AmberTableColumn } from '@amber-hub/ui'
import { Trash2 } from '@amber-hub/ui/icons'
import type { ApiKeySummary } from '../../services/apiKeyService'
import { apiKeyStatus, formatApiKeyDate, formatApiKeyDescription } from '../../utils/formatApiKey'

defineProps<{
  apiKeys: ApiKeySummary[]
  loading: boolean
  error?: string | null
}>()

const emit = defineEmits<{ retry: []; delete: [apiKey: ApiKeySummary] }>()

const columns: AmberTableColumn<ApiKeySummary>[] = [
  {
    key: 'description',
    title: 'Description',
    value: (item) => formatApiKeyDescription(item.description),
  },
  { key: 'createdAt', title: 'Created', value: (item) => formatApiKeyDate(item.createdAt) },
  { key: 'expiresAt', title: 'Expires', value: (item) => formatApiKeyDate(item.expiresAt) },
  { key: 'status', title: 'Status' },
]

// An expired key's text is dimmed; its badge already says Expired.
const DIMMED_COLUMNS = ['description', 'createdAt', 'expiresAt'] as const

function isExpired(apiKey: ApiKeySummary): boolean {
  return apiKeyStatus(apiKey.expiresAt) === 'expired'
}
</script>
