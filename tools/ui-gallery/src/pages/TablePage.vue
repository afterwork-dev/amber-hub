<script setup lang="ts">
import { ref } from 'vue'
import {
  AmberButton,
  AmberEmptyState,
  AmberIconButton,
  AmberTable,
  type AmberTableColumn,
  type AmberTableSort,
} from '@amber-hub/ui'
import { SearchX, Trash2 } from '@amber-hub/ui/icons'

interface Month {
  month: string
  label: string
  assetsCents: number
  liabilitiesCents: number
}

interface Entry {
  id: number
  name: string
  serialNo: string
  purchaseDate: string
  valueCents: number
  location: string
}

const eur = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })
const formatEur = (cents: number) => eur.format(cents / 100)
const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

const months: Month[] = [
  {
    month: '2026-11',
    label: 'November 2026',
    assetsCents: 18_452_000,
    liabilitiesCents: 2_150_000,
  },
  { month: '2026-10', label: 'October 2026', assetsCents: 18_120_500, liabilitiesCents: 2_210_000 },
  {
    month: '2026-09',
    label: 'September 2026',
    assetsCents: 17_804_250,
    liabilitiesCents: 2_270_000,
  },
  { month: '2026-08', label: 'August 2026', assetsCents: 17_390_000, liabilitiesCents: 2_330_000 },
]

const monthColumns: AmberTableColumn<Month>[] = [
  { key: 'label', title: 'Month', sortable: true, sortValue: (row) => row.month },
  {
    key: 'assetsCents',
    title: 'Assets',
    numeric: true,
    sortable: true,
    value: (row) => formatEur(row.assetsCents),
  },
  {
    key: 'liabilitiesCents',
    title: 'Liabilities',
    numeric: true,
    sortable: true,
    value: (row) => formatEur(row.liabilitiesCents),
  },
  {
    key: 'networth',
    title: 'Net worth',
    numeric: true,
    sortable: true,
    value: (row) => formatEur(row.assetsCents - row.liabilitiesCents),
    sortValue: (row) => row.assetsCents - row.liabilitiesCents,
  },
]
const monthFooter = {
  label: 'Average',
  networth: formatEur(
    Math.round(
      months.reduce((sum, row) => sum + row.assetsCents - row.liabilitiesCents, 0) / months.length,
    ),
  ),
}
const monthSort = ref<AmberTableSort | null>({ key: 'label', order: 'desc' })
const lastOpened = ref<string>()

const initialEntries: Entry[] = [
  {
    id: 1,
    name: 'Gold bar 100 g',
    serialNo: 'AU-20391',
    purchaseDate: '2024-03-12',
    valueCents: 712_000,
    location: 'Safe',
  },
  {
    id: 2,
    name: 'Krugerrand',
    serialNo: '',
    purchaseDate: '2023-11-02',
    valueCents: 189_500,
    location: 'Bank box',
  },
  {
    id: 3,
    name: 'Silver coins',
    serialNo: 'AG-5512',
    purchaseDate: '2025-06-30',
    valueCents: 42_000,
    location: 'Home',
  },
]
const entries = ref<Entry[]>([...initialEntries])
const entryColumns: AmberTableColumn<Entry>[] = [
  { key: 'name', title: 'Name', sortable: true },
  { key: 'serialNo', title: 'Serial no', hideBelow: 'tablet' },
  {
    key: 'purchaseDate',
    title: 'Purchased',
    sortable: true,
    value: (row) => formatDate(row.purchaseDate),
    hideBelow: 'phone',
  },
  {
    key: 'valueCents',
    title: 'Value',
    numeric: true,
    sortable: true,
    value: (row) => formatEur(row.valueCents),
  },
  { key: 'location', title: 'Location', hideBelow: 'phone' },
]
const wrapEntries: Entry[] = [
  {
    id: 1,
    name: 'Krugerrand 1 oz, minted for the 50th anniversary',
    serialNo: 'KR-2017-0042',
    purchaseDate: '2024-11-03',
    valueCents: 245_050,
    location: 'Safe deposit box',
  },
  {
    id: 2,
    name: 'Grandfather’s pocket watch',
    serialNo: 'PW-1931-7',
    purchaseDate: '2019-06-01',
    valueCents: 1_250_000,
    location: 'Home',
  },
  {
    id: 3,
    name: 'Maple Leaf',
    serialNo: 'ML-19-118',
    purchaseDate: '2023-02-17',
    valueCents: 189_900,
    location: 'Bank box',
  },
]
const wrapColumns: AmberTableColumn<Entry>[] = [
  { key: 'name', title: 'Name', wrap: true },
  { key: 'serialNo', title: 'Serial no' },
  { key: 'purchaseDate', title: 'Purchase date', value: (row) => formatDate(row.purchaseDate) },
  {
    key: 'valueCents',
    title: 'Purchase value',
    numeric: true,
    value: (row) => formatEur(row.valueCents),
  },
  { key: 'location', title: 'Location' },
]
const selectedEntry = ref<number[]>([2])
function removeEntry(entry: Entry) {
  entries.value = entries.value.filter((candidate) => candidate.id !== entry.id)
}
function resetEntries() {
  entries.value = [...initialEntries]
}

const longMonths: Month[] = Array.from({ length: 24 }, (_, index) => {
  const date = new Date(Date.UTC(2026, 10 - index, 1))
  return {
    month: date.toISOString().slice(0, 7),
    label: date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
    assetsCents: 18_452_000 - index * 310_000,
    liabilitiesCents: 2_150_000 + index * 60_000,
  }
})

const retries = ref(0)
</script>

<template>
  <h2 class="section-heading">Sortable, with a footer</h2>
  <AmberTable
    v-model:sort="monthSort"
    :columns="monthColumns"
    :rows="months"
    row-key="month"
    caption="Net worth by month"
    interactive
    :footer="monthFooter"
  >
    <template #cell-label="{ row, value }">
      <button type="button" class="amber-table__row-link" @click="lastOpened = row.label">
        {{ value }}
      </button>
    </template>
  </AmberTable>
  <p class="result">
    Sorted by: {{ monthSort ? `${monthSort.key} (${monthSort.order})` : '—' }} · Last opened:
    {{ lastOpened ?? '—' }}
  </p>

  <h2 class="section-heading">Row actions, selection and narrow screens</h2>
  <p class="note">
    Serial no hides below 1024px; Purchased and Location hide below 768px. Use the viewport presets
    to see it.
  </p>
  <AmberTable
    :columns="entryColumns"
    :rows="entries"
    row-key="id"
    caption="Treasury entries"
    hide-caption
    :selected-keys="selectedEntry"
    actions-label="Entry actions"
  >
    <template #actions="{ row }">
      <AmberIconButton
        :icon="Trash2"
        :ariaLabel="`Delete ${row.name}`"
        size="sm"
        @click="removeEntry(row)"
      />
    </template>
    <template #empty>
      <AmberEmptyState
        :icon="SearchX"
        title="Nothing matches these filters"
        description="Try another category."
      >
        <template #action
          ><AmberButton variant="ghost" @click="resetEntries">Clear filters</AmberButton></template
        >
      </AmberEmptyState>
    </template>
  </AmberTable>
  <div class="row reset-row">
    <AmberButton @click="resetEntries">Reset</AmberButton>
  </div>

  <h2 class="section-heading">A wrapping column</h2>
  <p class="note">
    Name has <code>wrap</code>, so long names take a second line before the table scrolls. It never
    gets narrower than 160px or its longest word. Narrow the window to see it.
  </p>
  <AmberTable
    data-testid="wrap-table"
    :columns="wrapColumns"
    :rows="wrapEntries"
    row-key="id"
    caption="Long names"
    hide-caption
  />

  <h2 class="section-heading">Stacked on phones</h2>
  <p class="note">
    With <code>stack-on-phone</code>, each row below 768px becomes a block: the main cell on top,
    then a label and value line per column, and empty cells are left out. Nothing scrolls sideways.
    Narrow the window, or open the phone viewport, to see it.
  </p>
  <AmberTable
    data-testid="stack-table"
    :columns="wrapColumns"
    :rows="wrapEntries"
    row-key="id"
    caption="Stacked on phones"
    hide-caption
    stack-on-phone
  >
    <template #actions="{ row }">
      <AmberIconButton :icon="Trash2" size="sm" :ariaLabel="`Delete ${row.name}`" />
    </template>
  </AmberTable>

  <h2 class="section-heading">Fixed height, pinned header</h2>
  <AmberTable
    class="fixed-height"
    :columns="monthColumns"
    :rows="longMonths"
    row-key="month"
    caption="Two years of net worth"
    hide-caption
  />

  <h2 class="section-heading">States</h2>
  <div class="state-grid">
    <figure class="state">
      <AmberTable
        :columns="monthColumns"
        :rows="[]"
        row-key="month"
        caption="Loading"
        hide-caption
        loading
      />
      <figcaption class="token-usage">Loading with no data yet</figcaption>
    </figure>
    <figure class="state">
      <AmberTable
        :columns="monthColumns"
        :rows="months.slice(0, 2)"
        row-key="month"
        caption="Refreshing"
        hide-caption
        loading
      />
      <figcaption class="token-usage">Refreshing existing data</figcaption>
    </figure>
    <figure class="state">
      <AmberTable
        :columns="monthColumns"
        :rows="[]"
        row-key="month"
        caption="Empty"
        hide-caption
        empty-title="No months yet"
        empty-description="Record your first month to start tracking."
      />
      <figcaption class="token-usage">Empty</figcaption>
    </figure>
    <figure class="state">
      <AmberTable
        :columns="monthColumns"
        :rows="[]"
        row-key="month"
        caption="Error"
        hide-caption
        error="We couldn't load your months."
        @retry="retries++"
      />
      <figcaption class="token-usage">Error (retries: {{ retries }})</figcaption>
    </figure>
  </div>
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
  gap: var(--amber-space-4);
}

.reset-row {
  margin-top: var(--amber-space-4);
}

.note,
.result {
  margin: var(--amber-space-4) 0;
  color: var(--amber-text-secondary);
}

.fixed-height {
  height: 320px;
}

.state-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(420px, 100%), 1fr));
  gap: var(--amber-space-6);
}

.state {
  margin: 0;
}

.state .token-usage {
  margin-top: var(--amber-space-2);
}
</style>
