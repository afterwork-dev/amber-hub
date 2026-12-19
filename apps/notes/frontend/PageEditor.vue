<template>
  <div class="notes-editor" @keydown="onKeydown">
    <div class="notes-editor__bar">
      <amber-segmented-control v-model="mode" :items="modes" size="sm" ariaLabel="Editor view" />
      <span class="notes-editor__status amber-type-caption" :class="statusClass" role="status">
        {{ statusText }}
      </span>
      <amber-button variant="primary" :loading="finishing" @click="finish">Done</amber-button>
    </div>

    <amber-status-message v-if="autosave.status.value === 'failed'" variant="error">
      Your changes couldn’t be saved. They’re still here, and saving tries again every few seconds.
    </amber-status-message>

    <amber-text-field v-model="title" label="Title" placeholder="Untitled" :error="titleError" />

    <amber-text-area
      v-show="mode === 'write'"
      v-model="body"
      ariaLabel="Text"
      placeholder="Write in Markdown…"
      auto-grow
      :rows="16"
      :error="bodyError"
    />
    <template v-if="mode === 'preview'">
      <amber-markdown v-if="body.trim()" class="notes-editor__preview" :source="body" />
      <p v-else class="amber-m-0 amber-text-muted">Nothing to preview yet.</p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  AmberButton,
  AmberMarkdown,
  AmberSegmentedControl,
  AmberStatusMessage,
  AmberTextArea,
  AmberTextField,
  useToast,
} from '@amber-hub/ui'
import { BODY_MAX_LENGTH, TITLE_MAX_LENGTH, type Page, type PageChanges } from '../shared/types'
import type { NotesApi } from './notesApi'
import { pageTitle } from './pageTree'
import { useAutosave } from './useAutosave'

const props = defineProps<{ page: Page; api: NotesApi }>()

const emit = defineEmits<{ saved: [page: Page]; gone: []; done: [] }>()

const toast = useToast()

const modes = [
  { value: 'write' as const, label: 'Write' },
  { value: 'preview' as const, label: 'Preview' },
]
const mode = ref<'write' | 'preview'>('write')
const title = ref(props.page.title)
const body = ref(props.page.body)
const finishing = ref(false)

const titleError = computed(() =>
  title.value.trim().length > TITLE_MAX_LENGTH
    ? `Keep the title to ${TITLE_MAX_LENGTH} characters.`
    : undefined,
)
const bodyError = computed(() =>
  body.value.length > BODY_MAX_LENGTH
    ? `A page holds up to ${BODY_MAX_LENGTH.toLocaleString('en')} characters. Move some of it to a subpage.`
    : undefined,
)

const autosave = useAutosave<Required<PageChanges>>(async (changes) => {
  const saved = await props.api.updatePage(props.page.id, changes)
  if (!saved) {
    // Deleted meanwhile, say in another tab: there's nothing left to save into.
    emit('gone')
    throw new Error('The page no longer exists.')
  }
  emit('saved', saved)
})

watch([title, body], () => {
  // Changes that can't be saved wait here, shown as field errors, until they can.
  if (titleError.value || bodyError.value) return
  autosave.change({ title: title.value.trim(), body: body.value })
})

const statusText = computed(() => {
  if (titleError.value || bodyError.value) return 'Not saved'
  switch (autosave.status.value) {
    case 'failed':
      return 'Not saved'
    case 'saving':
    case 'unsaved':
      return 'Saving…'
    default:
      return 'Saved'
  }
})
const statusClass = computed(() =>
  autosave.status.value === 'failed' || titleError.value || bodyError.value
    ? 'amber-text-error'
    : 'amber-text-muted',
)

async function save(): Promise<boolean> {
  try {
    return await autosave.flush()
  } catch {
    return false
  }
}

async function finish(): Promise<void> {
  if (titleError.value || bodyError.value) return
  finishing.value = true
  const saved = await save()
  finishing.value = false
  if (saved) emit('done')
}

function onKeydown(event: KeyboardEvent): void {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
    event.preventDefault()
    void save()
  }
}

function onBeforeUnload(event: BeforeUnloadEvent): void {
  if (autosave.status.value !== 'saved') event.preventDefault()
}

onMounted(() => window.addEventListener('beforeunload', onBeforeUnload))

onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', onBeforeUnload)
  // Leaving by back, a link or another page: save what's left, but don't keep retrying for a
  // page that's no longer open.
  const name = pageTitle({ title: title.value.trim() })
  void save().then((saved) => {
    if (saved) return
    autosave.stop()
    toast.show({ message: `Your last changes to “${name}” couldn’t be saved.`, variant: 'error' })
  })
})
</script>
