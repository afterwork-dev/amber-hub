<template>
  <AmberDialog :model-value="modelValue" title="New entry" @update:model-value="close">
    <form
      :id="formId"
      class="amber-flex amber-flex-column amber-gap-4"
      novalidate
      @submit.prevent="save"
    >
      <AmberStatusMessage v-if="error" variant="error" role="alert">{{ error }}</AmberStatusMessage>

      <AmberTextField v-model="name" label="Name" :error="errors.name" />
      <AmberTextField v-model="serialNo" label="Serial No" :error="errors.serialNo" />
      <AmberTextField
        v-model="purchaseDate"
        label="Purchase date"
        placeholder="DD-MM-YYYY"
        :error="errors.purchaseDate"
      />
      <AmberTextField
        v-model="purchaseValue"
        label="Purchase value"
        suffix="€"
        inputmode="decimal"
        :error="errors.purchaseValue"
      />
      <AmberSelect
        v-model="locationId"
        label="Location"
        placeholder="Choose a location"
        :items="locationItems"
        :error="errors.locationId"
      />
      <AmberSelect
        v-model="categoryId"
        label="Category"
        placeholder="Choose a category"
        :items="categoryItems"
        :error="errors.categoryId"
      />
    </form>

    <template #actions>
      <AmberButton @click="close">Cancel</AmberButton>
      <AmberButton
        variant="primary"
        type="submit"
        :form="formId"
        :disabled="saving"
        :loading="saving"
      >
        Save
      </AmberButton>
    </template>
  </AmberDialog>
</template>

<script lang="ts">
// Save sits in the dialog's actions, outside the form, and finds it by id. A module counter keeps
// that id unique even if the app is mounted twice on one page, which useId() alone does not.
let formCount = 0
</script>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import {
  AmberButton,
  AmberDialog,
  AmberSelect,
  AmberStatusMessage,
  AmberTextField,
  type AmberSelectItem,
} from '@amber-hub/ui'
import { ENTRY_CATEGORIES } from '../shared/entry-categories'
import { MAX_NAME_LENGTH, MAX_SERIAL_NO_LENGTH } from '../shared/entry-limits'
import { LOCATIONS } from '../shared/locations'
import { isValidPurchaseDate } from '../shared/purchaseDate'
import type { NewEntryInput } from '../shared/types'
import { parseDateInput } from './parseDateInput'
import { parseEurInput } from './parseEurInput'

const props = withDefaults(
  defineProps<{ modelValue: boolean; error?: string | null; saving?: boolean }>(),
  { error: null, saving: false },
)

const emit = defineEmits<{
  'update:modelValue': [open: boolean]
  save: [entry: NewEntryInput]
}>()

const formId = `treasury-new-entry-form-${formCount++}`

const locationItems: AmberSelectItem<string>[] = LOCATIONS.map((location) => ({
  value: location.id,
  label: location.name,
}))
const categoryItems: AmberSelectItem<string>[] = ENTRY_CATEGORIES.map((category) => ({
  value: category.id,
  label: category.name,
}))

const name = ref('')
const serialNo = ref('')
const purchaseDate = ref('')
const purchaseValue = ref('')
const locationId = ref<string | null>(null)
const categoryId = ref<string | null>(null)

type Field = 'name' | 'serialNo' | 'purchaseDate' | 'purchaseValue' | 'locationId' | 'categoryId'

// Checked on save only, so nothing is flagged while the user is still typing. A field's message
// goes away as soon as its value changes, and comes back on the next save if still wrong.
const errors = reactive<Partial<Record<Field, string>>>({})

function validate(): boolean {
  const trimmedName = name.value.trim()
  errors.name =
    trimmedName === ''
      ? 'A name is required.'
      : trimmedName.length > MAX_NAME_LENGTH
        ? `Keep the name to ${MAX_NAME_LENGTH} characters or fewer.`
        : undefined

  errors.serialNo =
    serialNo.value.trim().length > MAX_SERIAL_NO_LENGTH
      ? `Keep the serial number to ${MAX_SERIAL_NO_LENGTH} characters or fewer.`
      : undefined

  errors.purchaseDate =
    purchaseDate.value && !isValidPurchaseDate(parseDateInput(purchaseDate.value) ?? '')
      ? 'Enter a real date as DD-MM-YYYY that is not in the future.'
      : undefined

  errors.purchaseValue =
    purchaseValue.value && !parseEurInput(purchaseValue.value).valid
      ? 'Enter an amount in euros, for example 1.234,56.'
      : undefined

  errors.locationId = locationId.value ? undefined : 'A location is required.'
  errors.categoryId = categoryId.value ? undefined : 'A category is required.'

  return Object.values(errors).every((message) => message === undefined)
}

const fields: Record<Field, typeof name | typeof locationId> = {
  name,
  serialNo,
  purchaseDate,
  purchaseValue,
  locationId,
  categoryId,
}
for (const [field, value] of Object.entries(fields) as [Field, typeof name][]) {
  watch(value, () => (errors[field] = undefined))
}

// The dialog outlives its content, so without this a closed-and-reopened dialog would still hold
// whatever was typed the last time round.
watch(
  () => props.modelValue,
  (open) => {
    if (open) return

    name.value = ''
    serialNo.value = ''
    purchaseDate.value = ''
    purchaseValue.value = ''
    locationId.value = null
    categoryId.value = null
    for (const field of Object.keys(errors) as Field[]) errors[field] = undefined
  },
)

function close(): void {
  emit('update:modelValue', false)
}

function save(): void {
  if (props.saving || !validate()) return

  const entry: NewEntryInput = {
    name: name.value.trim(),
    categoryId: categoryId.value ?? '',
    locationId: locationId.value ?? '',
  }

  if (serialNo.value.trim() !== '') entry.serialNo = serialNo.value.trim()
  const date = parseDateInput(purchaseDate.value)
  if (date !== null) entry.purchaseDate = date

  const value = parseEurInput(purchaseValue.value)
  if (value.valid && value.cents !== undefined) entry.purchaseValueCents = value.cents

  emit('save', entry)
}
</script>
