<template>
  <div class="amber-col-span-12">
    <AppFrontendHost
      v-if="frontend"
      :app-id="props.appId"
      :entry="frontend.entry"
      :app-name="displayName"
      :path="appPath"
      @navigate="onNavigate"
    />
    <h1 v-else-if="displayName" class="amber-type-heading amber-m-0">{{ displayName }}</h1>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAppsStore } from '../../stores/appsStore'
import AppFrontendHost from '../../components/apps/AppFrontendHost.vue'
import { appPathFrom, hubPathFor } from '../../utils/appPath'

const props = defineProps<{ appId: string }>()

const route = useRoute()
const router = useRouter()
const appsStore = useAppsStore()

const displayName = computed(() => appsStore.appFor(props.appId)?.displayName)
const frontend = computed(() => appsStore.appFor(props.appId)?.frontend ?? null)
const appPath = computed(() => appPathFrom(route.fullPath, props.appId))

function onNavigate(path: string, replace: boolean): void {
  const target = hubPathFor(props.appId, path)
  void (replace ? router.replace(target) : router.push(target))
}

function redirectIfAppMissing(): void {
  if (!appsStore.loading && appsStore.apps.length > 0 && !displayName.value) {
    router.push({ name: 'dashboard' })
  }
}

onMounted(() => {
  if (appsStore.apps.length === 0) {
    appsStore.load().then(redirectIfAppMissing)
  } else {
    redirectIfAppMissing()
  }
})

watch(() => appsStore.apps, redirectIfAppMissing)
</script>
