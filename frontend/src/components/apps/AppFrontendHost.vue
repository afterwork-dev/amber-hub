<template>
  <div>
    <AmberLoadingState v-if="loading" :label="appName ? `Loading ${appName}…` : 'Loading…'" />
    <AmberStatusMessage v-else-if="error" variant="error">{{ error }}</AmberStatusMessage>
    <div v-show="!loading && !error" ref="container"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { AmberLoadingState, AmberStatusMessage } from '@amber-hub/ui'
import { useAppFrontendLoader } from '../../composables/useAppFrontendLoader'

const props = defineProps<{ appId: string; entry: string; appName?: string }>()

const container = ref<HTMLElement | null>(null)
const { load, unload, loading, error } = useAppFrontendLoader(container)

onMounted(() => {
  load(props.appId, props.entry)
})

watch(
  () => [props.appId, props.entry],
  () => {
    load(props.appId, props.entry)
  },
)

onBeforeUnmount(() => {
  unload()
})
</script>
