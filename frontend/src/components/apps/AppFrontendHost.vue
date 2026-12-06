<template>
  <div>
    <div
      v-if="loading"
      role="status"
      aria-live="polite"
      class="amber-flex amber-items-center amber-gap-2"
    >
      <AmberSpinner />
      <span>Loading…</span>
    </div>
    <AmberStatusMessage v-else-if="error" variant="error">{{ error }}</AmberStatusMessage>
    <div v-show="!loading && !error" ref="container"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { AmberSpinner, AmberStatusMessage } from '@amber-hub/ui'
import { useAppFrontendLoader } from '../../composables/useAppFrontendLoader'

const props = defineProps<{ appId: string; entry: string }>()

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
