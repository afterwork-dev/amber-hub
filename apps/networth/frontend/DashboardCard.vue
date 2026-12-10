<template>
  <AmberCard>
    <template #title>
      <h2 class="amber-type-subheading amber-m-0">{{ title }}</h2>
      <p v-if="subtitle" class="amber-type-caption amber-text-muted amber-m-0">{{ subtitle }}</p>
    </template>

    <slot />
  </AmberCard>
</template>

<script setup lang="ts">
import { AmberCard } from '@amber-hub/ui'

defineProps<{ title: string; subtitle?: string }>()
</script>
