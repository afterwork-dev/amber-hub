<template>
  <AmberDialog :model-value="modelValue" title="Delete API key" @update:model-value="close">
    <AmberStatusMessage v-if="error" variant="error" class="amber-mb-4">
      {{ error }}
    </AmberStatusMessage>

    <p>
      Delete <strong>{{ description }}</strong
      ><template v-if="created">, created {{ created }}</template
      >? This cannot be undone, and anything using this key will stop working immediately.
    </p>

    <template #actions>
      <AmberButton variant="secondary" surface="raised" @click="close">Cancel</AmberButton>
      <AmberButton variant="danger" surface="raised" :loading="deleting" @click="emit('confirm')">
        Delete
      </AmberButton>
    </template>
  </AmberDialog>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { AmberButton, AmberDialog, AmberStatusMessage } from '@amber-hub/ui'
import type { ApiKeySummary } from '../../services/apiKeyService'
import { formatApiKeyDate, formatApiKeyDescription } from '../../utils/formatApiKey'

// Built on AmberDialog rather than useConfirm(): the dialog stays open while the key is being
// deleted and shows the error if that fails, which a confirm that resolves on click can't do.
const props = withDefaults(
  defineProps<{
    modelValue: boolean
    apiKey?: ApiKeySummary | null
    deleting?: boolean
    error?: string | null
  }>(),
  { apiKey: null, deleting: false, error: null },
)

const emit = defineEmits<{
  'update:modelValue': [open: boolean]
  confirm: []
}>()

const description = computed(() => formatApiKeyDescription(props.apiKey?.description ?? ''))
const created = computed(() => (props.apiKey ? formatApiKeyDate(props.apiKey.createdAt) : ''))

function close(): void {
  emit('update:modelValue', false)
}
</script>
