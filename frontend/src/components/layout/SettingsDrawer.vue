<template>
  <AmberNavDrawer app-name="Amber Hub" label="Settings">
    <AmberNavSection label="Settings">
      <AmberNavItem
        :as="RouterLink"
        :to="{ name: 'settings-api-key' }"
        :active="route.name === 'settings-api-key'"
      >
        API Key
      </AmberNavItem>
    </AmberNavSection>
  </AmberNavDrawer>
</template>

<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'
import { AmberNavDrawer, AmberNavItem, AmberNavSection } from '@amber-hub/ui'

const route = useRoute()
</script>
