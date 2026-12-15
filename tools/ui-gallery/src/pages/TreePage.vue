<script setup lang="ts">
import { ref } from 'vue'
import { AmberCard, AmberTree, type AmberTreeItem } from '@amber-hub/ui'

const notebook: AmberTreeItem[] = [
  {
    id: 'finance',
    label: 'Personal finance',
    children: [
      {
        id: 'investing',
        label: 'Investing',
        children: [
          { id: 'etfs', label: 'ETFs and index funds' },
          { id: 'dividends', label: 'Dividends and payout dates' },
        ],
      },
      { id: 'taxes', label: 'Taxes' },
      { id: 'budget', label: 'Monthly budget' },
    ],
  },
  {
    id: 'languages',
    label: 'Languages',
    children: [
      { id: 'japanese', label: 'Japanese', children: [{ id: 'kanji', label: 'Kanji lists' }] },
      { id: 'spanish', label: 'Spanish' },
    ],
  },
  { id: 'reading', label: 'Reading list' },
]

const expanded = ref(['finance', 'investing'])
const active = ref<string | null>('dividends')

const filtered: AmberTreeItem[] = [
  { id: 'taxes', label: 'Taxes', description: 'Personal finance' },
  { id: 'etfs', label: 'ETFs and index funds', description: 'Personal finance / Investing' },
]

const long: AmberTreeItem[] = [
  {
    id: 'course',
    label: 'Introduction to machine learning, Stanford online course, autumn term',
    children: [
      {
        id: 'week',
        label: 'Week 3: logistic regression and regularisation',
        description: 'Introduction to machine learning, Stanford online course',
      },
    ],
  },
]
</script>

<template>
  <h2 class="section-heading">Notebook</h2>
  <p class="note">
    The chevron opens and closes an entry; the title picks it. Picked: {{ active ?? 'none' }}.
  </p>
  <AmberCard class="tree-card">
    <AmberTree
      v-model:expanded="expanded"
      :items="notebook"
      :active-id="active"
      aria-label="Notebook pages"
      @select="active = $event"
    />
  </AmberCard>

  <h2 class="section-heading">Filtered, with descriptions</h2>
  <p class="note">A flat list of matches, each with where it sits as a second line.</p>
  <AmberCard class="tree-card">
    <AmberTree :items="filtered" active-id="etfs" aria-label="Matching pages" />
  </AmberCard>

  <h2 class="section-heading">Long titles</h2>
  <p class="note">Titles and descriptions stay on one line and end in an ellipsis.</p>
  <AmberCard class="tree-card tree-card--narrow">
    <AmberTree :items="long" :expanded="['course']" aria-label="Course pages" />
  </AmberCard>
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

.note {
  margin: 0 0 var(--amber-space-4);
  color: var(--amber-text-secondary);
}

.tree-card {
  max-width: 320px;
}

.tree-card--narrow {
  max-width: 260px;
}
</style>
