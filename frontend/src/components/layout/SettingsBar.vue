<template>
  <AmberTopBar app-name="Settings">
    <template #start>
      <AmberIconButton
        :icon="ArrowLeft"
        ariaLabel="Back"
        :as="RouterLink"
        :to="{ name: 'dashboard' }"
      />
    </template>
  </AmberTopBar>
</template>

<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { AmberIconButton, AmberTopBar } from '@amber-hub/ui'
import { ArrowLeft } from '@amber-hub/ui/icons'
</script>
