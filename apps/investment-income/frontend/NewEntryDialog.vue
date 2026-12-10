<template>
  <amber-dialog :model-value="modelValue" title="New entry" @update:model-value="close">
    <amber-status-message v-if="error" variant="error" class="amber-mb-4">
      {{ error }}
    </amber-status-message>

    <form :id="formId" novalidate @submit.prevent="save">
      <amber-text-field
        v-model="payoutDate"
        label="Payout date"
        placeholder="DD-MM-YYYY"
        :error="errors.payoutDate"
        class="amber-mb-4"
      />
      <amber-text-field
        v-model="amount"
        label="Amount"
        suffix="€"
        inputmode="decimal"
        :error="errors.amount"
        class="amber-mb-4"
      />

      <amber-status-message v-if="assetsError" variant="error" class="amber-mb-4">
        <p class="amber-m-0">{{ assetsError }}</p>
        <amber-button variant="ghost" size="sm" class="amber-mt-2" @click="emit('retry-assets')">
          Try again
        </amber-button>
      </amber-status-message>

      <amber-select
        v-model="assetId"
        label="Asset"
        placeholder="Choose an asset"
        :items="assetItems"
        :error="errors.assetId"
        :hint="assets.length === 0 ? NO_ASSETS : undefined"
      />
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
import { computed, reactive, ref, watch } from 'vue'
import {
  AmberButton,
  AmberDialog,
  AmberSelect,
  AmberStatusMessage,
  AmberTextField,
  type AmberSelectItem,
} from '@amber-hub/ui'
import { isValidPayoutDate } from '../shared/payoutDate'
import type { InvestmentIncomeAsset, NewEntryInput } from '../shared/types'
import { firstError, optional, type Rule } from './fieldRules'
import { parseDateInput } from './parseDateInput'
import { parseEurInput } from './parseEurInput'

const formId = `investment-income-new-entry-${++formCount}`

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    assets: InvestmentIncomeAsset[]
    error?: string | null
    assetsError?: string | null
    saving?: boolean
  }>(),
  { error: null, assetsError: null, saving: false },
)

const emit = defineEmits<{
  'update:modelValue': [open: boolean]
  save: [entry: NewEntryInput]
  'retry-assets': []
}>()

const NO_ASSETS = 'Add an asset with “New Asset” first.'

const required =
  (message: string): Rule =>
  (value) =>
    String(value ?? '').trim() !== '' || message

const payoutDateRules: Rule[] = [
  required('A payout date is required.'),
  optional(
    (value) =>
      isValidPayoutDate(parseDateInput(String(value)) ?? '') ||
      'Enter a real date as DD-MM-YYYY that is not in the future.',
  ),
]

const amountRules: Rule[] = [
  required('An amount is required.'),
  optional(
    (value) =>
      parseEurInput(String(value)).valid || 'Enter an amount in euros, for example 1.234,56.',
  ),
  optional((value) => {
    const parsed = parseEurInput(String(value))
    return !parsed.valid || (parsed.cents ?? 0) > 0 || 'Enter an amount greater than zero.'
  }),
]

const assetRules: Rule[] = [(value) => Boolean(value) || 'An asset is required.']

const assetItems = computed<AmberSelectItem<string>[]>(() =>
  props.assets.map((asset) => ({ value: asset.id, label: asset.name })),
)

const payoutDate = ref('')
const amount = ref('')
const assetId = ref<string | null>(null)

// Fields are checked on save; a field's message goes once it is edited.
const errors = reactive<{ payoutDate?: string; amount?: string; assetId?: string }>({})
watch(payoutDate, () => (errors.payoutDate = undefined))
watch(amount, () => (errors.amount = undefined))
watch(assetId, () => (errors.assetId = undefined))

// The dialog outlives its content, so without this a closed-and-reopened dialog would still hold
// whatever was typed the last time round.
watch(
  () => props.modelValue,
  (open) => {
    if (open) return

    payoutDate.value = ''
    amount.value = ''
    assetId.value = null
    errors.payoutDate = undefined
    errors.amount = undefined
    errors.assetId = undefined
  },
)

function close(): void {
  emit('update:modelValue', false)
}

function save(): void {
  if (props.saving) return

  errors.payoutDate = firstError(payoutDateRules, payoutDate.value)
  errors.amount = firstError(amountRules, amount.value)
  errors.assetId = firstError(assetRules, assetId.value)
  if (errors.payoutDate || errors.amount || errors.assetId) return

  const date = parseDateInput(payoutDate.value)
  const parsed = parseEurInput(amount.value)
  if (date === null || !parsed.valid || parsed.cents === undefined) return

  emit('save', {
    payoutDate: date,
    amountCents: parsed.cents,
    assetId: assetId.value ?? '',
  })
}
</script>
