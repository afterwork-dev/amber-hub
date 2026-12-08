<script setup lang="ts">
import { ref } from 'vue'
import {
  AmberButton,
  AmberDialog,
  AmberIconButton,
  AmberSelect,
  AmberTextField,
  useConfirm,
} from '@amber-hub/ui'
import { Diff, Plus, Trash2 } from '@amber-hub/ui/icons'

const confirm = useConfirm()

const basicOpen = ref(false)
const persistentOpen = ref(false)
const lastResult = ref<boolean>()

// A month of net worth entries: rows of fields, enough of them to make the body scroll.
const wideOpen = ref(false)
const categories = [
  { value: 'cash', label: 'Cash' },
  { value: 'stocks', label: 'Stocks' },
  { value: 'property', label: 'Property' },
  { value: 'loan', label: 'Loan' },
]
let nextKey = 0
const rows = ref(
  [
    ['Current account', 'cash', '4.210,00'],
    ['Savings account', 'cash', '12.500,00'],
    ['ETF portfolio', 'stocks', '38.900,00'],
    ['Flat', 'property', '310.000,00'],
    ['Mortgage', 'loan', '-182.000,00'],
    ['Car loan', 'loan', '-6.400,00'],
  ].map(([name = '', category = 'cash', amount = '']) => ({
    key: nextKey++,
    name,
    category,
    amount,
  })),
)
function flip(value: string) {
  return value.startsWith('-') ? value.slice(1) : `-${value}`
}

async function ask(options: Parameters<typeof confirm>[0]) {
  lastResult.value = await confirm(options)
}
</script>

<template>
  <h2 class="section-heading">Dialog</h2>
  <div class="row">
    <AmberButton @click="basicOpen = true">Open dialog</AmberButton>
    <AmberButton @click="persistentOpen = true">Open persistent dialog</AmberButton>
  </div>

  <h2 class="section-heading">Wide dialog</h2>
  <p class="result">
    size="lg" for rows of fields. When the content is taller than the window only the body scrolls,
    so the title and the actions stay in view. "Delete month" sits in the actions-start slot.
  </p>
  <div class="row row--spaced">
    <AmberButton @click="wideOpen = true">Open wide dialog</AmberButton>
  </div>

  <h2 class="section-heading">Confirm</h2>
  <div class="row">
    <AmberButton
      @click="
        ask({ title: 'Archive budget?', message: 'You can restore it from the archive later.' })
      "
    >
      Confirm
    </AmberButton>
    <AmberButton
      @click="
        ask({
          title: 'Delete budget?',
          message: 'This removes the budget and its entries for good.',
          confirmLabel: 'Delete',
          destructive: true,
        })
      "
    >
      Delete
    </AmberButton>
  </div>
  <p class="result">Last result: {{ lastResult === undefined ? '—' : lastResult }}</p>

  <AmberDialog v-model="basicOpen" title="Rename budget">
    Pick a new name for this budget. Entries keep their history.
    <template #actions>
      <AmberButton variant="secondary" surface="raised" @click="basicOpen = false">
        Cancel
      </AmberButton>
      <AmberButton variant="primary" @click="basicOpen = false">Save</AmberButton>
    </template>
  </AmberDialog>

  <AmberDialog v-model="wideOpen" size="lg" title="November 2026">
    <div class="month-form">
      <div class="month-row month-row--period">
        <AmberSelect
          :model-value="11"
          label="Month"
          :items="[{ value: 11, label: 'November' }]"
          disabled
        />
        <AmberSelect
          :model-value="2026"
          label="Year"
          :items="[{ value: 2026, label: '2026' }]"
          disabled
        />
      </div>
      <div
        v-for="(row, index) in rows"
        :key="row.key"
        class="month-row"
        role="group"
        :aria-label="`Entry ${index + 1}`"
      >
        <AmberTextField v-model="row.name" label="Name" />
        <AmberSelect v-model="row.category" label="Category" :items="categories" />
        <AmberTextField v-model="row.amount" label="Amount" suffix="€" inputmode="decimal">
          <template #trailing>
            <AmberIconButton
              :icon="Diff"
              size="sm"
              ariaLabel="Switch between asset and liability"
              @click="row.amount = flip(row.amount)"
            />
          </template>
        </AmberTextField>
        <AmberIconButton
          :icon="Trash2"
          ariaLabel="Remove entry"
          class="month-remove"
          @click="rows.splice(index, 1)"
        />
      </div>
      <div>
        <AmberButton
          variant="ghost"
          :leading-icon="Plus"
          @click="rows.push({ key: nextKey++, name: '', category: 'cash', amount: '' })"
        >
          Add entry
        </AmberButton>
      </div>
    </div>
    <template #actions-start>
      <AmberButton variant="secondary" surface="raised" @click="wideOpen = false">
        Delete month
      </AmberButton>
    </template>
    <template #actions>
      <AmberButton variant="secondary" surface="raised" @click="wideOpen = false">
        Cancel
      </AmberButton>
      <AmberButton variant="primary" @click="wideOpen = false">Save</AmberButton>
    </template>
  </AmberDialog>

  <AmberDialog v-model="persistentOpen" persistent title="Finish setup">
    Escape and clicks outside do nothing here. Use the button to leave.
    <template #actions>
      <AmberButton variant="primary" @click="persistentOpen = false">Done</AmberButton>
    </template>
  </AmberDialog>
</template>

<style scoped>
.section-heading {
  margin: var(--amber-space-8) 0 var(--amber-space-4);
  font-size: var(--amber-type-subheading-size);
  font-weight: var(--amber-type-subheading-weight);
  line-height: var(--amber-type-subheading-line-height);
}

.section-heading:first-child {
  margin-top: 0;
}

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--amber-space-4);
}

.result {
  margin: var(--amber-space-4) 0 0;
}

.row--spaced {
  margin-top: var(--amber-space-4);
}

.month-form {
  display: flex;
  flex-direction: column;
  gap: var(--amber-space-4);
}

.month-row {
  display: grid;
  grid-template-columns: 4fr 3fr 3fr auto;
  align-items: end;
  gap: var(--amber-space-4);
}

.month-row--period {
  grid-template-columns: 1fr 1fr;
}

/* On phones, name and category take the full row and the amount shares one with Remove. */
@media (max-width: 767.98px) {
  .month-row {
    grid-template-columns: 1fr auto;
  }

  .month-row--period {
    grid-template-columns: 1fr 1fr;
  }

  .month-row > :nth-child(-n + 2):not(.month-row--period > *) {
    grid-column: 1 / -1;
  }
}
</style>
