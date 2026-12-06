<template>
  <!-- amber-grow fills the page height, so the narrow drawer overlay covers the whole screen. -->
  <AmberAppShell class="amber-grow">
    <template #top-bar><SettingsBar /></template>
    <template #drawer><SettingsDrawer /></template>
    <router-view />
  </AmberAppShell>
</template>

<script setup lang="ts">
import { AmberAppShell } from '@amber-hub/ui'
import SettingsBar from '../../components/layout/SettingsBar.vue'
import SettingsDrawer from '../../components/layout/SettingsDrawer.vue'
</script>
