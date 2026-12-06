<template>
  <!-- amber-grow fills the page height, so the drawer runs to the bottom of the screen. -->
  <AmberAppShell class="amber-grow">
    <template #top-bar><NavBar /></template>
    <template #drawer><HomeDrawer /></template>
    <router-view />
  </AmberAppShell>
</template>

<script setup lang="ts">
import { AmberAppShell } from '@amber-hub/ui'
import NavBar from '../../components/layout/NavBar.vue'
import HomeDrawer from '../../components/layout/HomeDrawer.vue'
</script>
