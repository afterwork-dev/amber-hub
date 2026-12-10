<template>
  <amber-dialog :model-value="modelValue" title="New asset" @update:model-value="close">
    <amber-status-message v-if="error" variant="error" class="amber-mb-4">
      {{ error }}
    </amber-status-message>

    <form :id="formId" novalidate @submit.prevent="save">
      <amber-text-field v-model="name" label="Name" :error="errors.name" class="amber-mb-4" />
      <amber-text-field v-model="bookingName" label="Booking name" :error="errors.bookingName" />
    </form>

    <template #actions>
      <amber-button variant="secondary" surface="raised" @click="close">Cancel</amber-button>
      <amber-button variant="primary" type="submit" :form="formId" :loading="saving">
        Save
      </amber-button>
    </template>
  </amber-dialog>
</template>

<script lang="ts">
// Save sits outside the form, in the dialog's actions, and reaches it by id. A module counter
// keeps that id unique even if the dialog is mounted more than once on a page.
let formCount = 0
</script>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { AmberButton, AmberDialog, AmberStatusMessage, AmberTextField } from '@amber-hub/ui'
import { MAX_BOOKING_NAME_LENGTH, MAX_NAME_LENGTH } from '../shared/entry-limits'
import type { NewAssetInput } from '../shared/types'
import { firstError, optionalText, requiredText, type Rule } from './fieldRules'

const formId = `investment-income-new-asset-${++formCount}`

const props = withDefaults(
  defineProps<{ modelValue: boolean; error?: string | null; saving?: boolean }>(),
  { error: null, saving: false },
)

const nameRules: Rule[] = requiredText('name', MAX_NAME_LENGTH)
const bookingNameRules: Rule[] = optionalText('booking name', MAX_BOOKING_NAME_LENGTH)

const emit = defineEmits<{
  'update:modelValue': [open: boolean]
  save: [asset: NewAssetInput]
}>()

const name = ref('')
const bookingName = ref('')

// Fields are checked on save; a field's message goes once it is edited.
const errors = reactive<{ name?: string; bookingName?: string }>({})
watch(name, () => (errors.name = undefined))
watch(bookingName, () => (errors.bookingName = undefined))

// The dialog outlives its content, so clear it on close or a reopen still holds the last input.
watch(
  () => props.modelValue,
  (open) => {
    if (open) return

    name.value = ''
    bookingName.value = ''
    errors.name = undefined
    errors.bookingName = undefined
  },
)

function close(): void {
  emit('update:modelValue', false)
}

function save(): void {
  if (props.saving) return

  errors.name = firstError(nameRules, name.value)
  errors.bookingName = firstError(bookingNameRules, bookingName.value)
  if (errors.name || errors.bookingName) return

  const asset: NewAssetInput = { name: name.value.trim() }
  if (bookingName.value.trim() !== '') asset.bookingName = bookingName.value.trim()

  emit('save', asset)
}
</script>
