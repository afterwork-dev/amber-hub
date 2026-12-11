<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, ref } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import {
  AmberAppShell,
  AmberConfirmHost,
  AmberNavDrawer,
  AmberNavItem,
  AmberNavSection,
  AmberToastHost,
  AmberTopBar,
} from '@amber-hub/ui'
import { groups, pages } from './pages'
import { findPreset, frameWidthKey, viewportPresets, type ViewportPreset } from './viewports'

const route = useRoute()
const router = useRouter()

const preset = computed(() => findPreset(route.query.viewport))
const viewportQuery = computed(() => (preset.value ? { viewport: preset.value.id } : {}))
const title = computed(() => pages.find((page) => page.path === route.path)?.title)

// A group with no pages yet has nothing to link to, so it gets no section.
const nav = groups
  .map((group) => ({ group, pages: pages.filter((page) => page.group === group) }))
  .filter((entry) => entry.pages.length > 0)

function select(next: ViewportPreset | undefined) {
  const query = { ...route.query }
  if (next) query.viewport = next.id
  else delete query.viewport
  router.push({ query })
}

const frame = ref<HTMLElement>()
const frameWidth = ref(0)
provide(frameWidthKey, frameWidth)

let observer: ResizeObserver | undefined
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    if (entry) frameWidth.value = entry.borderBoxSize[0]?.inlineSize ?? 0
  })
  if (frame.value) observer.observe(frame.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <!-- The gallery's own frame is the AmberUI app shell: the drawer lists the pages and, below
       1024px, hides behind the top bar's menu button. -->
  <AmberAppShell class="gallery">
    <template #top-bar><AmberTopBar app-name="AmberUI" /></template>

    <template #drawer>
      <!-- No header: the top bar already names the gallery. -->
      <AmberNavDrawer label="Gallery pages">
        <AmberNavSection v-for="entry in nav" :key="entry.group" :label="entry.group">
          <AmberNavItem
            v-for="page in entry.pages"
            :key="page.path"
            :as="RouterLink"
            :to="{ path: page.path, query: viewportQuery }"
            :active="route.path === page.path"
          >
            {{ page.title }}
          </AmberNavItem>
        </AmberNavSection>
      </AmberNavDrawer>
    </template>

    <div class="gallery-main">
      <div class="gallery-toolbar" role="toolbar" aria-label="Viewport">
        <button
          v-for="option in viewportPresets"
          :key="option.id"
          type="button"
          class="gallery-toolbar-button"
          :aria-pressed="preset?.id === option.id ? 'true' : 'false'"
          @click="select(option)"
        >
          {{ option.label }}
        </button>
        <button
          type="button"
          class="gallery-toolbar-button"
          :aria-pressed="preset ? 'false' : 'true'"
          @click="select(undefined)"
        >
          Full
        </button>
      </div>

      <div class="gallery-content">
        <div
          ref="frame"
          class="gallery-frame"
          data-testid="frame"
          :style="preset ? { width: `${preset.width}px` } : undefined"
        >
          <h1 class="gallery-title">{{ title }}</h1>
          <AmberToastHost>
            <AmberConfirmHost><RouterView /></AmberConfirmHost>
          </AmberToastHost>
        </div>
      </div>
    </div>
  </AmberAppShell>
</template>
