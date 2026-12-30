<template>
  <!-- No header: the top bar already names the Hub. -->
  <AmberNavDrawer>
    <AmberNavItem :as="RouterLink" :to="{ name: 'dashboard' }" :active="route.name === 'dashboard'">
      Dashboard
    </AmberNavItem>
    <AmberNavSection
      v-for="section in appsStore.sections"
      :key="section.label"
      :label="section.label"
    >
      <AmberNavItem
        v-for="app in section.apps"
        :key="app.id"
        :as="RouterLink"
        :to="{ name: 'app-view', params: { appId: app.id } }"
        :active="route.name === 'app-view' && route.params.appId === app.id"
      >
        {{ app.displayName }}
      </AmberNavItem>
    </AmberNavSection>
  </AmberNavDrawer>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { AmberNavDrawer, AmberNavItem, AmberNavSection } from '@amber-hub/ui'
import { useAppsStore } from '../../stores/appsStore'

const route = useRoute()
const appsStore = useAppsStore()

onMounted(() => {
  if (appsStore.apps.length === 0) {
    appsStore.load()
  }
})
</script>
