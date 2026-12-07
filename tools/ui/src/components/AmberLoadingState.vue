<script setup lang="ts">
import AmberSpinner from './AmberSpinner.vue'
import { useAppearDelay } from './useAppearDelay'

export interface AmberLoadingStateProps {
  label?: string
}

withDefaults(defineProps<AmberLoadingStateProps>(), {
  label: 'Loading…',
})

const shown = useAppearDelay(() => true)
</script>

<template>
  <div
    class="amber-loading-state"
    :class="{ 'amber-loading-state--pending': !shown }"
    role="status"
    aria-live="polite"
    aria-busy="true"
  >
    <AmberSpinner :size="32" :delay="false" aria-hidden="true" />
    <div class="amber-loading-state__label">{{ label }}</div>
  </div>
</template>
