<script setup lang="ts">
export interface AmberPageHeaderProps {
  title?: string
  level?: 1 | 2
}

withDefaults(defineProps<AmberPageHeaderProps>(), {
  title: undefined,
  level: 1,
})

defineSlots<{
  title?: () => unknown
  leading?: () => unknown
  actions?: () => unknown
}>()
</script>

<template>
  <header class="amber-page-header">
    <div v-if="$slots.leading" class="amber-page-header__leading"><slot name="leading" /></div>
    <component :is="`h${level}`" class="amber-page-header__title">
      <slot name="title">{{ title }}</slot>
    </component>
    <div v-if="$slots.actions" class="amber-page-header__actions"><slot name="actions" /></div>
  </header>
</template>
