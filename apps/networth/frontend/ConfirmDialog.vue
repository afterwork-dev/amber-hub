<template>
  <AmberDialog
    :model-value="modelValue"
    :title="title"
    :persistent="busy"
    @update:model-value="close"
  >
    <AmberStatusMessage v-if="error" variant="error" class="amber-mb-4">
      {{ error }}
    </AmberStatusMessage>

    <p class="amber-m-0">{{ message }}</p>

    <template #actions>
      <AmberButton surface="raised" :disabled="busy" @click="close">Cancel</AmberButton>
      <AmberButton variant="danger" :loading="busy" @click="emit('confirm')">
        {{ confirmText }}
      </AmberButton>
    </template>
  </AmberDialog>
</template>

<script setup lang="ts">
import { AmberButton, AmberDialog, AmberStatusMessage } from '@amber-hub/ui'

// AmberConfirmDialog resolves as soon as it is answered. Deleting a month waits for the backend
// and can fail, so this dialog stays open with the Delete button busy, and shows the error.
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
