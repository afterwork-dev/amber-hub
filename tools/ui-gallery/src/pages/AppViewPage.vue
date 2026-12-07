<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  AmberButton,
  AmberCard,
  AmberPageHeader,
  AmberSegmentedControl,
  type AmberSegmentedItem,
} from '@amber-hub/ui'
import { Plus } from '@amber-hub/ui/icons'
import DemoShell from '../components/DemoShell.vue'

// An app's main view as the apps build it: a page header, a filter that becomes a select on
// phones, and a grid of interactive cards (4.18, 4.14, 4.5, section 5 grid).
const category = ref('all')
const categories: AmberSegmentedItem<string>[] = [
  { value: 'all', label: 'All' },
  { value: 'gold', label: 'Gold' },
  { value: 'collectible', label: 'Collectible' },
  { value: 'inheritance', label: 'Inheritance' },
]

const assets = [
  { id: 'krugerrand', name: 'Krugerrand 1 oz', category: 'gold', total: '€ 2.412,80' },
  { id: 'bar', name: 'Gold bar 100 g', category: 'gold', total: '€ 7.630,00' },
  { id: 'watch', name: 'Pocket watch', category: 'inheritance', total: '€ 1.150,00' },
  { id: 'stamps', name: 'Stamp collection', category: 'collectible', total: '€ 640,00' },
  { id: 'coins', name: 'Roman coins', category: 'collectible', total: '€ 980,50' },
]
const visible = computed(() =>
  category.value === 'all' ? assets : assets.filter((asset) => asset.category === category.value),
)
const opened = ref<string>()
</script>

<template>
  <DemoShell>
    <div class="amber-col-span-12 amber-flex amber-flex-column amber-gap-6">
      <AmberPageHeader title="Treasury" :level="2">
        <template #actions>
          <AmberButton variant="primary" :leading-icon="Plus">New</AmberButton>
        </template>
      </AmberPageHeader>

      <AmberSegmentedControl
        v-model="category"
        :items="categories"
        aria-label="Filter entries by category"
        select-on-phone
        class="demo-filter"
      />

      <ul class="amber-grid demo-card-list" aria-label="Assets">
        <li
          v-for="asset in visible"
          :key="asset.id"
          class="amber-col-span-4 amber-col-span-tablet-6 amber-col-span-phone-12"
        >
          <AmberCard interactive class="demo-asset-card">
            <template #title>
              <h3 class="amber-type-body amber-m-0">
                <button type="button" class="amber-card__link" @click="opened = asset.name">
                  {{ asset.name }}
                </button>
              </h3>
            </template>
            <p class="amber-type-subheading amber-text-primary amber-m-0 demo-total">
              {{ asset.total }}
            </p>
          </AmberCard>
        </li>
      </ul>

      <p class="amber-text-secondary amber-m-0" aria-live="polite">
        Opened: {{ opened ?? '—' }}. The filter turns into a select, and the cards go from three
        across to two and then one, as the browser window gets narrower than tablet (1024px) and
        phone (768px).
      </p>
    </div>
  </DemoShell>
</template>

<style scoped>
.demo-filter {
  align-self: flex-start;
}

.demo-card-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.demo-asset-card {
  height: 100%;
}

.demo-total {
  white-space: nowrap;
}
</style>
