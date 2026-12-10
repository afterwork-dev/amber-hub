<template>
  <AmberDialog :model-value="modelValue" :title="title" size="lg" @update:model-value="close">
    <form
      ref="form"
      class="amber-flex amber-flex-column amber-gap-6"
      novalidate
      @submit.prevent="save"
    >
      <AmberStatusMessage v-if="error" variant="error">{{ error }}</AmberStatusMessage>

      <div class="amber-grid">
        <AmberSelect
          v-model="monthNumber"
          label="Month"
          placeholder="Choose a month"
          class="amber-col-span-6 amber-col-span-phone-7"
          :items="MONTH_OPTIONS"
          :error="monthError"
          :disabled="editing"
        />
        <AmberSelect
          v-model="year"
          label="Year"
          placeholder="Choose a year"
          class="amber-col-span-6 amber-col-span-phone-5"
          :items="yearItems"
          :error="yearError"
          :disabled="editing"
        />
      </div>

      <section class="amber-flex amber-flex-column amber-gap-4" aria-labelledby="networth-entries">
        <h3 id="networth-entries" class="amber-type-overline amber-text-muted amber-m-0">
          Entries
        </h3>

        <month-entry-row
          v-for="(row, index) in rows"
          :key="row.key"
          v-model:name="row.name"
          v-model:category="row.category"
          v-model:amount="row.amount"
          v-model:quantity="row.quantity"
          :index="index"
          :removable="rows.length > 1"
          :autofocus="row.key === focusKey"
          :show-errors="submitted"
          @remove="rows.splice(index, 1)"
        />

        <div>
          <AmberButton variant="ghost" :leading-icon="Plus" @click="addRow">Add entry</AmberButton>
        </div>
      </section>

      <dl class="amber-grid amber-m-0" aria-live="polite">
        <div v-for="total in totals" :key="total.label" class="amber-col-span-4">
          <dt class="amber-type-caption amber-text-muted">{{ total.label }}</dt>
          <dd class="amber-type-body amber-text-primary amber-m-0">{{ formatEur(total.cents) }}</dd>
        </div>
      </dl>
    </form>

    <template v-if="month" #actions-start>
      <AmberButton surface="raised" :disabled="saving" @click="emit('delete', month)">
        Delete month
      </AmberButton>
    </template>

    <template #actions>
      <AmberButton surface="raised" @click="close">Cancel</AmberButton>
      <AmberButton variant="primary" :loading="saving" @click="save">Save</AmberButton>
    </template>
  </AmberDialog>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  AmberButton,
  AmberDialog,
  AmberSelect,
  AmberStatusMessage,
  type AmberSelectItem,
} from '@amber-hub/ui'
import { Plus } from '@amber-hub/ui/icons'
import { isValidMonth } from '../shared/entryMonth'
import { totalsOf } from '../shared/totals'
import type { MonthEntryInput, NetworthEntry } from '../shared/types'
import MonthEntryRow from './MonthEntryRow.vue'
import { isValidEntry } from './entryRules'
import { firstError, type Rule } from './fieldRules'
import { formatEur } from './formatEur'
import {
  defaultNewMonth,
  editRows,
  emptyRow,
  monthFrom,
  prefillRows,
  rowValueCents,
  toMonthEntry,
  yearOptions,
  type DraftRow,
} from './monthDraft'
import { formatMonth, MONTH_OPTIONS } from './monthLabel'
import { entriesOf } from './monthSummary'

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    /** The month being edited, or null for a new month */
    month: string | null
    entries: NetworthEntry[]
    error?: string | null
    saving?: boolean
  }>(),
  { error: null, saving: false },
)

const emit = defineEmits<{
  'update:modelValue': [open: boolean]
  save: [month: string, entries: MonthEntryInput[]]
  delete: [month: string]
}>()

const form = ref<HTMLFormElement | null>(null)
// Fields show their errors once the month was saved, and from then on update as they change.
const submitted = ref(false)
const monthNumber = ref<number | null>(null)
const year = ref<number | null>(null)
const rows = ref<DraftRow[]>([])
const focusKey = ref<number | null>(null)

const editing = computed(() => props.month !== null)
const title = computed(() => (props.month ? formatMonth(props.month) : 'New month'))
const recordedMonths = computed(() => [...new Set(props.entries.map((entry) => entry.month))])
const yearItems = computed<AmberSelectItem<number>[]>(() =>
  yearOptions(recordedMonths.value).map((option) => ({ value: option, label: String(option) })),
)
const selectedMonth = computed(() =>
  monthNumber.value && year.value ? monthFrom(year.value, monthNumber.value) : '',
)

const totals = computed(() => {
  const values = rows.value.map(rowValueCents).filter((value) => value !== null)
  const { assetsCents, liabilitiesCents, networthCents } = totalsOf(values)

  return [
    { label: 'Assets', cents: assetsCents },
    { label: 'Liabilities', cents: liabilitiesCents },
    { label: 'Net worth', cents: networthCents },
  ]
})

const monthRules: Rule[] = [
  (value) => Boolean(value) || 'A month is required.',
  () =>
    editing.value ||
    !recordedMonths.value.includes(selectedMonth.value) ||
    `${formatMonth(selectedMonth.value)} is already recorded. Open it from the table to edit it.`,
  () => isValidMonth(selectedMonth.value) || 'Pick a month that is not in the future.',
]

const yearRules: Rule[] = [(value) => Boolean(value) || 'A year is required.']

const monthError = computed(() =>
  submitted.value ? firstError(monthRules, monthNumber.value) : undefined,
)
const yearError = computed(() => (submitted.value ? firstError(yearRules, year.value) : undefined))

function start(): void {
  const latest = [...recordedMonths.value].sort().at(-1)
  const month = props.month ?? defaultNewMonth(latest)
  const [startYear = null, startMonth = null] = month.split('-').map(Number)

  year.value = startYear
  monthNumber.value = startMonth
  focusKey.value = null
  submitted.value = false
  if (props.month) rows.value = editRows(entriesOf(props.entries, props.month))
  else if (latest) rows.value = prefillRows(entriesOf(props.entries, latest))
  else rows.value = [emptyRow()]
}

watch(
  () => props.modelValue,
  (open) => {
    if (open) start()
  },
  { immediate: true },
)

function addRow(): void {
  const row = emptyRow()
  rows.value.push(row)
  focusKey.value = row.key
}

function close(): void {
  emit('update:modelValue', false)
}

async function save(): Promise<void> {
  submitted.value = true
  const valid = !monthError.value && !yearError.value && rows.value.every(isValidEntry)
  if (!valid) {
    // Take the person to the first field that needs fixing.
    await nextTick()
    form.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    return
  }

  const entries = rows.value.map(toMonthEntry).filter((entry) => entry !== null)
  if (entries.length !== rows.value.length) return

  emit('save', selectedMonth.value, entries)
}
</script>
