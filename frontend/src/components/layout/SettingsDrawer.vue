<template>
  <!-- No header and no section label: the top bar already says Settings. Sections come back
       once settings has more than one area. -->
  <AmberNavDrawer label="Settings">
    <AmberNavItem
      :as="RouterLink"
      :to="{ name: 'settings-api-key' }"
      :active="route.name === 'settings-api-key'"
    >
      API Keys
    </AmberNavItem>
  </AmberNavDrawer>
</template>

<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'
import { AmberNavDrawer, AmberNavItem } from '@amber-hub/ui'

const route = useRoute()
</script>
