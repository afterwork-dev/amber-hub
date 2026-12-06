<template>
  <AmberDialog :model-value="modelValue" title="New API key" @update:model-value="close">
    <AmberStatusMessage v-if="error" variant="error" class="amber-mb-4">
      {{ error }}
    </AmberStatusMessage>

    <form novalidate @submit.prevent>
      <AmberTextField
        v-model="description"
        class="amber-mb-4"
        label="Description"
        :error="descriptionError"
      />
      <AmberSelect
        v-model="validityDays"
        label="Validity"
        :items="VALIDITY_OPTIONS"
        :error="validityError"
      />
    </form>

    <template #actions>
      <AmberButton variant="secondary" surface="raised" @click="close">Cancel</AmberButton>
      <AmberButton variant="primary" surface="raised" :loading="saving" @click="submit">
        Create
      </AmberButton>
    </template>
  </AmberDialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import {
  AmberButton,
  AmberDialog,
  AmberSelect,
  AmberStatusMessage,
  AmberTextField,
  type AmberSelectItem,
} from '@amber-hub/ui'
import type { CreateApiKeyInput, ValidityDays } from '../../services/apiKeyService'

const MAX_DESCRIPTION_LENGTH = 200

const VALIDITY_OPTIONS: AmberSelectItem<ValidityDays>[] = [
  { label: '30 days', value: 30 },
  { label: '60 days', value: 60 },
  { label: '90 days', value: 90 },
]

const props = withDefaults(
  defineProps<{ modelValue: boolean; error?: string | null; saving?: boolean }>(),
  { error: null, saving: false },
)

const emit = defineEmits<{
  'update:modelValue': [open: boolean]
  create: [input: CreateApiKeyInput]
}>()

const description = ref('')
const validityDays = ref<ValidityDays>(30)

// Fields are checked when Create is clicked, not while typing.
const descriptionError = ref<string>()
const validityError = ref<string>()

watch(
  () => props.modelValue,
  (open) => {
    if (open) return

    description.value = ''
    validityDays.value = 30
    descriptionError.value = undefined
    validityError.value = undefined
  },
)

function validate(): boolean {
  descriptionError.value =
    description.value.trim().length > MAX_DESCRIPTION_LENGTH
      ? `Keep the description to ${MAX_DESCRIPTION_LENGTH} characters or fewer.`
      : undefined
  validityError.value = validityDays.value ? undefined : 'A validity is required.'

  return !descriptionError.value && !validityError.value
}

function close(): void {
  emit('update:modelValue', false)
}

function submit(): void {
  if (!validate()) return

  const input: CreateApiKeyInput = { validityDays: validityDays.value }

  if (description.value.trim() !== '') input.description = description.value.trim()

  emit('create', input)
}
</script>
