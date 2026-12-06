<template>
  <AmberDialog :model-value="modelValue" title="Your new API key" persistent>
    <p class="amber-mb-4">
      Copy this key now. For your security it cannot be shown again once you close this dialog.
    </p>

    <AmberTextField :model-value="apiKey" class="amber-mb-4" label="API key" readonly />

    <AmberButton
      variant="secondary"
      surface="raised"
      :leading-icon="copied ? Check : Copy"
      aria-label="Copy API key"
      @click="copy"
    >
      {{ copied ? 'Copied' : 'Copy' }}
    </AmberButton>

    <AmberStatusMessage v-if="copyFailed" variant="error" class="amber-mt-4">
      Copying failed. Select the key above and copy it manually.
    </AmberStatusMessage>

    <span role="status" aria-live="polite" class="amber-sr-only">
      {{ copied ? 'API key copied to clipboard' : '' }}
    </span>

    <template #actions>
      <AmberButton variant="primary" surface="raised" @click="done">Done</AmberButton>
    </template>
  </AmberDialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { AmberButton, AmberDialog, AmberStatusMessage, AmberTextField } from '@amber-hub/ui'
import { Check, Copy } from '@amber-hub/ui/icons'

const props = defineProps<{ modelValue: boolean; apiKey: string }>()

const emit = defineEmits<{
  'update:modelValue': [open: boolean]
}>()

const copied = ref(false)
const copyFailed = ref(false)

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return

    copied.value = false
    copyFailed.value = false
  },
)

async function copy(): Promise<void> {
  try {
    await navigator.clipboard.writeText(props.apiKey)
    copied.value = true
    copyFailed.value = false
  } catch {
    copyFailed.value = true
  }
}

function done(): void {
  emit('update:modelValue', false)
}
</script>
