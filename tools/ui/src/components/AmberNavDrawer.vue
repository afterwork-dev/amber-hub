<script setup lang="ts">
import { inject } from 'vue'
import { appShellKey } from './appShell'

export interface AmberNavDrawerProps {
  appName?: string
  label?: string
}

withDefaults(defineProps<AmberNavDrawerProps>(), {
  appName: undefined,
  label: 'Main',
})

const shell = inject(appShellKey, undefined)
</script>

<template>
  <nav :id="shell?.drawerId" class="amber-nav-drawer" :aria-label="label">
    <div v-if="appName" class="amber-nav-drawer__header">
      <span class="amber-nav-drawer__name">{{ appName }}</span>
    </div>
    <div class="amber-nav-drawer__sections"><slot /></div>
    <div v-if="$slots.account" class="amber-nav-drawer__account"><slot name="account" /></div>
  </nav>
</template>
