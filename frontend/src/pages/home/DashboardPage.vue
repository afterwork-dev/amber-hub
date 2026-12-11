<template>
  <div class="amber-col-span-12 amber-flex amber-flex-column amber-gap-6">
    <AmberPageHeader title="Dashboard" />

    <AmberStatusMessage v-if="appsStore.error" variant="error" data-testid="apps-error">
      {{ appsStore.error }}
    </AmberStatusMessage>
    <AmberLoadingState
      v-else-if="(appsStore.loading || !settled) && appsStore.apps.length === 0"
      label="Loading your apps…"
    />
    <AmberEmptyState
      v-else-if="appsStore.apps.length === 0"
      :icon="LayoutGrid"
      title="No apps yet"
      description="Apps you install show up here."
    />
    <ul v-else class="amber-grid amber-m-0 amber-p-0 dashboard-apps" aria-label="Apps">
      <li
        v-for="app in appsStore.apps"
        :key="app.id"
        class="amber-col-span-4 amber-col-span-tablet-6 amber-col-span-phone-12"
      >
        <AmberCard interactive>
          <template #title>
            <h2
              class="amber-type-subheading amber-m-0 amber-flex amber-items-center amber-justify-between amber-gap-4"
            >
              <RouterLink
                class="amber-card__link"
                :to="{ name: 'app-view', params: { appId: app.id } }"
              >
                {{ app.displayName }}
              </RouterLink>
              <ChevronRight :size="20" class="amber-text-muted" aria-hidden="true" />
            </h2>
          </template>
        </AmberCard>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  AmberCard,
  AmberEmptyState,
  AmberLoadingState,
  AmberPageHeader,
  AmberStatusMessage,
} from '@amber-hub/ui'
import { ChevronRight, LayoutGrid } from '@amber-hub/ui/icons'
import { useAppsStore } from '../../stores/appsStore'

// The same apps as the drawer, as tiles, so on a phone they're one tap away instead of behind the
// menu. On a phone the drawer isn't mounted until it opens, so the dashboard loads them itself.
const appsStore = useAppsStore()
const settled = ref(appsStore.apps.length > 0)

onMounted(async () => {
  if (appsStore.apps.length === 0 && !appsStore.loading) await appsStore.load()
  settled.value = true
})
</script>

<style scoped>
.dashboard-apps {
  list-style: none;
}
</style>
