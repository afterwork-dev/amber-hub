<template>
  <div>
    <AmberLoadingState v-if="loading" :label="appName ? `Loading ${appName}…` : 'Loading…'" />
    <AmberStatusMessage v-else-if="error" variant="error">{{ error }}</AmberStatusMessage>
    <div v-show="!loading && !error" ref="container" @click="followOwnLink"></div>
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

/**
 * A plain click on a link to one of the app's own paths, such as `<a href="/apps/notes/n/42">`
 * in text the app shows, moves there like `navigate` does instead of loading the whole Hub
 * again. Links the app handles itself, links to other places, new-tab clicks and downloads are
 * left to the browser.
 */
function followOwnLink(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0) return
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const link = event
    .composedPath()
    .find((target): target is HTMLAnchorElement => target instanceof HTMLAnchorElement)
  if (!link?.href || link.hasAttribute('download')) return
  if (link.target && link.target !== '_self') return
  const url = new URL(link.href)
  const base = `/apps/${encodeURIComponent(props.appId)}`
  if (url.origin !== window.location.origin) return
  if (url.pathname !== base && !url.pathname.startsWith(`${base}/`)) return
  event.preventDefault()
  emit('navigate', `${url.pathname.slice(base.length) || '/'}${url.search}${url.hash}`, false)
}
</script>
