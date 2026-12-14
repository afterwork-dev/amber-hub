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

const props = withDefaults(
  defineProps<{
    appId: string
    entry: string
    appName?: string
    /** The app's own part of the address, such as `/n/42`. */
    path?: string
  }>(),
  { appName: undefined, path: '/' },
)

const emit = defineEmits<{
  /** The app asked to move to one of its own paths. */
  navigate: [path: string, replace: boolean]
}>()

const container = ref<HTMLElement | null>(null)
const { load, unload, notifyPath, loading, error } = useAppFrontendLoader(container, {
  getPath: () => props.path,
  navigate: (path, replace) => emit('navigate', path, replace),
})

onMounted(() => {
  load(props.appId, props.entry)
})

watch(
  () => [props.appId, props.entry],
  () => {
    load(props.appId, props.entry)
  },
)

// A new path within the same app (navigate, back, forward) doesn't remount it: it's told.
watch(
  () => props.path,
  (path) => notifyPath(path),
)

onBeforeUnmount(() => {
  unload()
})
</script>
