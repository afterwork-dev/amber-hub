<script setup lang="ts">
import { ref } from 'vue'
import {
  AmberButton,
  AmberIconButton,
  AmberMenu,
  AmberMenuItem,
  AmberPageHeader,
} from '@amber-hub/ui'
import { ArrowLeft, EllipsisVertical, Plus } from '@amber-hub/ui/icons'

const menuOpen = ref(false)
</script>

<template>
  <!-- The demos use level 2: this gallery page already has its own h1. -->
  <h2 class="section-heading">Title and actions</h2>
  <div class="frame">
    <AmberPageHeader title="Treasury" :level="2">
      <template #actions>
        <AmberButton variant="primary" :leading-icon="Plus">New</AmberButton>
      </template>
    </AmberPageHeader>
  </div>

  <h2 class="section-heading">Two actions</h2>
  <div class="frame">
    <AmberPageHeader title="Investment Income" :level="2">
      <template #actions>
        <AmberButton>New asset</AmberButton>
        <AmberButton variant="primary">New</AmberButton>
      </template>
    </AmberPageHeader>
  </div>

  <h2 class="section-heading">Back and a more menu</h2>
  <div class="frame">
    <AmberPageHeader title="MSCI World ETF" :level="2">
      <template #leading>
        <AmberIconButton :icon="ArrowLeft" ariaLabel="Back to assets" />
      </template>
      <template #actions>
        <AmberMenu v-model="menuOpen">
          <template #trigger="{ props }">
            <AmberIconButton v-bind="props" :icon="EllipsisVertical" ariaLabel="Asset actions" />
          </template>
          <AmberMenuItem destructive>Delete asset</AmberMenuItem>
        </AmberMenu>
      </template>
    </AmberPageHeader>
  </div>

  <h2 class="section-heading">Narrow</h2>
  <p class="note">
    At 320px two text buttons leave the title less than 160px, so they wrap below it, aligned to the
    end. With only icon buttons the title stays on the row and ends in an ellipsis.
  </p>
  <div class="frame frame--narrow">
    <AmberPageHeader title="Investment Income" :level="2">
      <template #actions>
        <AmberButton>New asset</AmberButton>
        <AmberButton variant="primary">New</AmberButton>
      </template>
    </AmberPageHeader>
  </div>
  <div class="frame frame--narrow frame--spaced">
    <AmberPageHeader title="Vanguard FTSE All-World High Dividend Yield" :level="2">
      <template #leading>
        <AmberIconButton :icon="ArrowLeft" ariaLabel="Back" />
      </template>
    </AmberPageHeader>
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

.frame {
  max-width: 960px;
  padding: var(--amber-space-6);
  border: 1px dashed var(--amber-raised);
  border-radius: var(--amber-radius-lg);
  background: var(--amber-base);
}

.frame--narrow {
  max-width: 320px;
}

.frame--spaced {
  margin-top: var(--amber-space-4);
}

.note {
  margin: 0 0 var(--amber-space-4);
  color: var(--amber-text-secondary);
}
</style>
