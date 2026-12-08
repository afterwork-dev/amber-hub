<template>
  <amber-dialog :model-value="modelValue" :title="title" @update:model-value="close">
    <amber-status-message v-if="error" variant="error" class="amber-mb-4">
      {{ error }}
    </amber-status-message>

    <p class="amber-m-0">{{ message }}</p>

    <template #actions>
      <amber-button variant="secondary" surface="raised" :disabled="busy" @click="close">
        Cancel
      </amber-button>
      <amber-button variant="danger" surface="raised" :loading="busy" @click="emit('confirm')">
        {{ confirmText }}
      </amber-button>
    </template>
  </amber-dialog>
</template>

<script setup lang="ts">
import { AmberButton, AmberDialog, AmberStatusMessage } from '@amber-hub/ui'

// Built on AmberDialog rather than useConfirm(): the dialog stays open while the record is being
// deleted and shows the error if that fails, which a confirm that resolves on click can't do.
withDefaults(
  defineProps<{
    modelValue: boolean
    title: string
    message: string
    confirmText: string
    busy?: boolean
    error?: string | null
  }>(),
  { busy: false, error: null },
)

const emit = defineEmits<{ 'update:modelValue': [open: boolean]; confirm: [] }>()

function close(): void {
  emit('update:modelValue', false)
}
</script>
