<script lang="ts">
// useId() only counts within one Vue app, so a module counter keeps the label id unique across
// apps on the same page (as in useField.ts).
let groupCount = 0
</script>

<script setup lang="ts">
import { useId } from 'vue'

export interface AmberMenuGroupProps {
  label: string
}

defineProps<AmberMenuGroupProps>()

const labelId = `${useId()}-${groupCount++}`
</script>

<template>
  <div class="amber-menu__group" role="group" :aria-labelledby="labelId">
    <div :id="labelId" class="amber-menu__label" aria-hidden="true">{{ label }}</div>
    <slot />
  </div>
</template>
