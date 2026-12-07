<script setup lang="ts">
import { onMounted, ref, useTemplateRef } from 'vue'
import { AmberSegmentedControl, type AmberSegmentedItem } from '@amber-hub/ui'
import { ChartColumn, ChartLine, LayoutGrid, List } from '@amber-hub/ui/icons'

const period = ref('month')
const periods: AmberSegmentedItem<string>[] = [
  { value: 'month', label: 'Month' },
  { value: 'quarter', label: 'Quarter' },
  { value: 'year', label: 'Year' },
]

const category = ref('all')
const categories: AmberSegmentedItem<string>[] = [
  { value: 'all', label: 'All' },
  { value: 'gold', label: 'Gold' },
  { value: 'collectible', label: 'Collectible' },
  { value: 'inheritance', label: 'Inheritance' },
]

const filter = ref('all')
const filters: AmberSegmentedItem<string>[] = [
  { value: 'all', label: 'All' },
  ...categories.slice(1),
]

const chart = ref('bar')
const charts: AmberSegmentedItem<string>[] = [
  { value: 'bar', label: 'Bars', icon: ChartColumn },
  { value: 'line', label: 'Lines', icon: ChartLine },
]

const layout = ref('grid')
const layouts: AmberSegmentedItem<string>[] = [
  { value: 'grid', icon: LayoutGrid, ariaLabel: 'Grid' },
  { value: 'list', icon: List, ariaLabel: 'List' },
]

const small = ref('month')
const smallLayout = ref('list')
const block = ref('quarter')

const range = ref('month')
const ranges: AmberSegmentedItem<string>[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year', disabled: true },
  { value: 'all', label: 'All time' },
]
const disabledValue = ref('quarter')

// The state preview forces hover and focus on single segments with the gallery state classes.
const states = useTemplateRef<HTMLElement>('states')
const statesValue = ref('selected')
const statesItems: AmberSegmentedItem<string>[] = [
  { value: 'selected', label: 'Selected' },
  { value: 'hover', label: 'Hover' },
  { value: 'focus', label: 'Focus' },
]
onMounted(() => {
  const segments = states.value?.querySelectorAll('.amber-segmented__segment')
  segments?.[1]?.classList.add('amber-is-hover')
  segments?.[2]?.classList.add('amber-is-focus')
})
</script>

<template>
  <h2 class="section-heading">Segmented control</h2>
  <div class="row">
    <AmberSegmentedControl v-model="period" :items="periods" aria-label="Period" />
    <AmberSegmentedControl v-model="category" :items="categories" aria-label="Category" />
  </div>
  <p class="result">Period: {{ period }} · Category: {{ category }}</p>
  <p class="note">
    When a container is too narrow for the segments, labels end in an ellipsis. At phone width, four
    long labels don't fit: use selectOnPhone, below.
  </p>

  <h2 class="section-heading">Select on phones</h2>
  <p class="note">
    With select-on-phone, the control is a select with the same items below 768px of window width.
    Make the window narrow to see it switch.
  </p>
  <div class="row">
    <AmberSegmentedControl
      v-model="filter"
      :items="filters"
      select-on-phone
      aria-label="Treasury filter"
    />
  </div>
  <p class="result">Filter: {{ filter }}</p>

  <h2 class="section-heading">Icons</h2>
  <div class="row">
    <AmberSegmentedControl v-model="chart" :items="charts" aria-label="Chart type" />
    <AmberSegmentedControl v-model="layout" :items="layouts" aria-label="Layout" />
  </div>

  <h2 class="section-heading">Small</h2>
  <div class="row">
    <AmberSegmentedControl v-model="small" :items="periods" size="sm" aria-label="Small period" />
    <AmberSegmentedControl
      v-model="smallLayout"
      :items="layouts"
      size="sm"
      aria-label="Small layout"
    />
  </div>

  <h2 class="section-heading">Block</h2>
  <div class="block">
    <AmberSegmentedControl v-model="block" :items="periods" block aria-label="Block period" />
  </div>

  <h2 class="section-heading">States</h2>
  <p class="note">
    Selected, hover and focus; then a disabled segment (Year), which arrow keys skip, and a disabled
    control.
  </p>
  <div ref="states" class="row">
    <AmberSegmentedControl v-model="statesValue" :items="statesItems" aria-label="States" />
  </div>
  <div class="row row--spaced">
    <AmberSegmentedControl v-model="range" :items="ranges" aria-label="Range" />
    <AmberSegmentedControl
      v-model="disabledValue"
      :items="periods"
      disabled
      aria-label="Disabled period"
    />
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
  align-items: center;
  gap: var(--amber-space-4);
}

.row--spaced {
  margin-top: var(--amber-space-4);
}

.result,
.note {
  margin: var(--amber-space-4) 0 0;
}

.note {
  margin-bottom: var(--amber-space-4);
  color: var(--amber-text-secondary);
}

.block {
  max-width: 480px;
}
</style>
