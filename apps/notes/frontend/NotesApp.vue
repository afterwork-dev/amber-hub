<template>
  <div ref="root" class="notes" :class="{ 'notes--two-pane': twoPane }">
    <page-list
      v-if="twoPane || route.name === 'home'"
      v-model:expanded="expanded"
      v-model:filter="filter"
      class="notes__list"
      :pages="pages"
      :loading="pagesLoading"
      :error="pagesError"
      :active-id="activeId"
      :compact="twoPane"
      @select="openPage"
      @create="createPage(null)"
      @retry="loadPages"
    />

    <section v-if="twoPane || route.name === 'page'" class="notes__page">
      <template v-if="route.name === 'page'">
        <amber-loading-state v-if="pageLoading" label="Loading page…" />
        <div v-else-if="pageError" class="amber-flex amber-flex-column amber-gap-4">
          <amber-status-message variant="error">{{ pageError }}</amber-status-message>
          <div>
            <amber-button @click="loadPage(route.id)">Try again</amber-button>
          </div>
        </div>
        <amber-empty-state
          v-else-if="!page"
          :icon="FileQuestionMark"
          title="This page doesn’t exist"
          description="It may have been deleted."
        >
          <template #action>
            <amber-button @click="context.navigate('/')">Back to notes</amber-button>
          </template>
        </amber-empty-state>
        <page-editor
          v-else-if="route.editing"
          :key="page.id"
          :page="page"
          :api="api"
          @saved="rememberPage"
          @gone="forgetPages([page.id])"
          @done="context.navigate(pagePath(page.id), { replace: true })"
        />
        <page-view
          v-else
          :page="page"
          :show-back="!twoPane"
          @edit="context.navigate(pagePath(page.id, true), { replace: true })"
          @new-subpage="createPage(page.id)"
          @delete="deletePage(page)"
          @back="context.navigate('/')"
        />
      </template>
      <amber-empty-state
        v-else
        :icon="NotebookText"
        title="Pick a page"
        description="Or start a new one."
      />
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  AmberButton,
  AmberEmptyState,
  AmberLoadingState,
  AmberStatusMessage,
  useConfirm,
  useToast,
} from '@amber-hub/ui'
import { FileQuestionMark, NotebookText } from '@amber-hub/ui/icons'
import type { AppContext } from '@amber-hub/app-sdk/frontend'
import type { Page, PageSummary } from '../shared/types'
import type { NotesApi } from './notesApi'
import { pagePath, parseNotesPath } from './notesPath'
import { ancestorsOf, descendantsOf, pageTitle } from './pageTree'
import PageEditor from './PageEditor.vue'
import PageList from './PageList.vue'
import PageView from './PageView.vue'
import { useOnReturn } from './useOnReturn'
import { useWidth } from './useWidth'

const props = defineProps<{ context: AppContext; api: NotesApi }>()

const toast = useToast()
const confirm = useConfirm()

/** Below this width the list and the page take turns; from it on they sit side by side. */
const TWO_PANE_MIN_WIDTH = 720
const EXPANDED_KEY = 'amber-notes.expanded'

const root = ref<HTMLElement | null>(null)
const width = useWidth(root)
const twoPane = computed(() => width.value >= TWO_PANE_MIN_WIDTH)

const path = ref(props.context.path)
const stopListening = props.context.onPathChange((next) => (path.value = next))
onBeforeUnmount(stopListening)
const route = computed(() => parseNotesPath(path.value))
const activeId = computed(() => (route.value.name === 'page' ? route.value.id : null))

function openPage(id: string): void {
  props.context.navigate(pagePath(id))
}

// The list: every page's title and place, kept up to date by what the app does and, for changes
// made elsewhere, by refresh().
const pages = ref<PageSummary[]>([])
const pagesLoading = ref(true)
const pagesError = ref<string | null>(null)

async function loadPages(): Promise<void> {
  pagesLoading.value = true
  pagesError.value = null
  try {
    pages.value = await props.api.listPages()
  } catch {
    pagesError.value = 'Your pages couldn’t be loaded. Check your connection and try again.'
  } finally {
    pagesLoading.value = false
  }
}

// The open page, with its text. Pages already read stay at hand, so back and forward show them at
// once; refreshPage() then checks for a newer version.
const loadedPages = new Map<string, Page>()
const page = ref<Page | null>(null)
const pageLoading = ref(false)
const pageError = ref<string | null>(null)

async function loadPage(id: string): Promise<void> {
  pageError.value = null
  const known = loadedPages.get(id)
  if (known) {
    page.value = known
    void refreshPage(id)
    return
  }
  pageLoading.value = true
  page.value = null
  try {
    const loaded = await props.api.getPage(id)
    if (activeId.value !== id) return
    if (loaded) loadedPages.set(id, loaded)
    page.value = loaded
  } catch {
    if (activeId.value === id) {
      pageError.value = 'This page couldn’t be loaded. Check your connection and try again.'
    }
  } finally {
    if (activeId.value === id) pageLoading.value = false
  }
}

watch(
  activeId,
  (id) => {
    if (id) void loadPage(id)
    else page.value = null
  },
  { immediate: true },
)

/** Takes a saved page into the list and the open page. */
function rememberPage(saved: Page): void {
  loadedPages.set(saved.id, saved)
  if (activeId.value === saved.id) page.value = saved
  const summary: PageSummary = {
    id: saved.id,
    parentId: saved.parentId,
    title: saved.title,
    order: saved.order,
    updatedAt: saved.updatedAt,
  }
  const index = pages.value.findIndex((entry) => entry.id === saved.id)
  if (index === -1) pages.value = [...pages.value, summary]
  else pages.value = pages.value.map((entry, at) => (at === index ? summary : entry))
}

/**
 * Brings in what changed elsewhere, say through an MCP tool or on another device. It runs behind
 * what's on screen, so when it fails, that simply stays. A change made here while the answer was
 * on its way is newer than the answer, and wins.
 */
async function refreshPages(): Promise<void> {
  const before = pages.value
  const latest = await props.api.listPages().catch(() => before)
  // Nothing new: leave the list alone, so pages closed by hand stay closed.
  if (JSON.stringify(latest) === JSON.stringify(before)) return
  if (pages.value === before) pages.value = latest
}

async function refreshPage(id: string): Promise<void> {
  const before = loadedPages.get(id)
  if (!before) return
  const latest = await props.api.getPage(id).catch(() => before)
  if (loadedPages.get(id) !== before) return
  if (!latest) forgetPages([id])
  else if (latest.updatedAt !== before.updatedAt) rememberPage(latest)
}

let refreshing = false
async function refresh(): Promise<void> {
  // Returning from another tab counts twice: the page becomes visible, and gets the focus.
  if (refreshing || pagesLoading.value || pagesError.value) return
  refreshing = true
  // One after the other: a newer page goes into the list too, which would make the list's own
  // answer look outdated.
  await refreshPages()
  if (activeId.value) await refreshPage(activeId.value)
  refreshing = false
}
useOnReturn(() => void refresh())

function forgetPages(ids: string[]): void {
  for (const id of ids) loadedPages.delete(id)
  pages.value = pages.value.filter((entry) => !ids.includes(entry.id))
  if (page.value && ids.includes(page.value.id)) page.value = null
}

// Which pages show their subpages. Kept on this device, so the list opens as it was left.
function readExpanded(): string[] {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(EXPANDED_KEY) ?? '[]')
    return Array.isArray(stored) ? stored.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}
const expanded = ref<string[]>(readExpanded())
watch(expanded, (ids) => {
  try {
    window.localStorage.setItem(EXPANDED_KEY, JSON.stringify(ids))
  } catch {
    // Storage full or blocked: the list just opens closed next time.
  }
})

/**
 * Opens the pages above the open page, so it shows in the list, and the open page itself, so its
 * subpages show. The page itself opens once per visit: closing it by hand sticks.
 */
let openedOnVisit: string | null = null
watch(
  [activeId, pages],
  ([id]) => {
    if (!id) {
      openedOnVisit = null
      return
    }
    const wanted = ancestorsOf(pages.value, id).map((entry) => entry.id)
    if (openedOnVisit !== id && pages.value.some((entry) => entry.parentId === id)) {
      wanted.push(id)
      openedOnVisit = id
    }
    const missing = wanted.filter((entry) => !expanded.value.includes(entry))
    if (missing.length > 0) expanded.value = [...expanded.value, ...missing]
  },
  { immediate: true },
)

const filter = ref('')

async function createPage(parentId: string | null): Promise<void> {
  try {
    const created = await props.api.createPage({ parentId, title: '' })
    rememberPage(created)
    if (parentId && !expanded.value.includes(parentId)) {
      expanded.value = [...expanded.value, parentId]
    }
    props.context.navigate(pagePath(created.id, true))
  } catch {
    toast.show({ message: 'The page couldn’t be created. Try again.', variant: 'error' })
  }
}

async function deletePage(target: Page): Promise<void> {
  const below = descendantsOf(pages.value, target.id).length
  const ok = await confirm({
    title: `Delete “${pageTitle(target)}”?`,
    message:
      below === 0
        ? 'The page and its text are deleted for good.'
        : `The page and the ${below === 1 ? 'page' : `${below} pages`} under it are deleted for good.`,
    confirmLabel: 'Delete',
    destructive: true,
  })
  if (!ok) return
  try {
    const deleted = await props.api.deletePage(target.id)
    const parent = target.parentId
    forgetPages([target.id, ...deleted])
    props.context.navigate(parent && !deleted.includes(parent) ? pagePath(parent) : '/')
    toast.show({ message: `Deleted “${pageTitle(target)}”.`, variant: 'success' })
  } catch {
    toast.show({ message: 'The page couldn’t be deleted. Try again.', variant: 'error' })
  }
}

onMounted(loadPages)
</script>
