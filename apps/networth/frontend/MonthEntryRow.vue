<template>
  <div ref="root" class="networth-entry" role="group" :aria-label="`Entry ${index + 1}`">
    <AmberTextField v-model="name" label="Name" class="networth-entry__name" :error="errors.name" />

    <AmberSelect
      v-model="category"
      label="Category"
      class="networth-entry__category"
      placeholder="Choose a category"
      :items="CATEGORY_ITEMS"
      :error="errors.category"
    />

    <AmberTextField
      v-model="amount"
      label="Amount"
      class="networth-entry__amount"
      suffix="€"
      inputmode="decimal"
      :error="errors.amount"
      :hint="errors.amount ? undefined : valueHint"
    >
      <template #trailing>
        <AmberIconButton
          :icon="Diff"
          size="sm"
          ariaLabel="Switch between asset and liability"
          @click="switchSign"
        />
      </template>
    </AmberTextField>

    <AmberTextField
      v-model="quantity"
      label="Quantity"
      class="networth-entry__quantity"
      prefix="×"
      inputmode="decimal"
      :error="errors.quantity"
    />

    <AmberIconButton
      :icon="Trash2"
      class="networth-entry__remove"
      :ariaLabel="`Remove ${name.trim() || `entry ${index + 1}`}`"
      :disabled="!removable"
      @click="emit('remove')"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { AmberIconButton, AmberSelect, AmberTextField, type AmberSelectItem } from '@amber-hub/ui'
import { Diff, Trash2 } from '@amber-hub/ui/icons'
import { CATEGORIES, type Category } from '../shared/categories'
import { entryErrors, type EntryErrors } from './entryRules'
import { formatEur } from './formatEur'
import { rowValueCents } from './monthDraft'
import { parseQuantityInput } from './parseQuantityInput'

const props = defineProps<{
  index: number
  removable: boolean
  autofocus?: boolean
  /** Set once the month was saved, so a fresh row isn't flagged before anyone typed in it */
  showErrors?: boolean
}>()

const emit = defineEmits<{ remove: [] }>()

const name = defineModel<string>('name', { required: true })
const category = defineModel<Category | null>('category', { required: true })
const amount = defineModel<string>('amount', { required: true })
const quantity = defineModel<string>('quantity', { required: true })

const CATEGORY_ITEMS: AmberSelectItem<Category>[] = CATEGORIES.map(({ value, title }) => ({
  value,
  label: title,
}))

const root = ref<HTMLElement | null>(null)

const errors = computed<EntryErrors>(() =>
  props.showErrors
    ? entryErrors({
        name: name.value,
        category: category.value,
        amount: amount.value,
        quantity: quantity.value,
      })
    : {},
)

const valueHint = computed(() => {
  const value = rowValueCents({ amount: amount.value, quantity: quantity.value })
  if (value === null || parseQuantityInput(quantity.value) === 1) return undefined

  return `= ${formatEur(value)}`
})

function switchSign(): void {
  amount.value = amount.value.startsWith('-') ? amount.value.slice(1) : `-${amount.value}`
}

// A row added while the dialog is open gets focus, so typing can go straight on. The `autofocus`
// attribute only applies on page load, so focus it here.
onMounted(() => {
  if (props.autofocus) root.value?.querySelector('input')?.focus()
})
</script>
