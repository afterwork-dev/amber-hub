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

    <div
      v-show="mode === 'write'"
      ref="writer"
      class="notes-editor__writer"
      @paste="onPaste"
      @dragover="onDragOver"
      @drop="onDrop"
    >
      <amber-text-area
        v-model="body"
        ariaLabel="Text"
        placeholder="Write in Markdown…"
        auto-grow
        :rows="16"
        :error="bodyError"
      />
      <div class="notes-editor__pictures">
        <amber-button size="sm" :leading-icon="ImagePlus" @click="picker?.click()">
          Add picture
        </amber-button>
        <span class="amber-type-caption amber-text-muted">or paste or drop one into the text</span>
        <input
          ref="picker"
          class="amber-sr-only"
          type="file"
          accept="image/*"
          multiple
          tabindex="-1"
          aria-hidden="true"
          @change="onPick"
        />
      </div>
    </div>
    <template v-if="mode === 'preview'">
      <amber-markdown v-if="body.trim()" class="notes-editor__preview" :source="body" />
      <p v-else class="amber-m-0 amber-text-muted">Nothing to preview yet.</p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  AmberButton,
  AmberMarkdown,
  AmberSegmentedControl,
  AmberStatusMessage,
  AmberTextArea,
  AmberTextField,
  useToast,
} from '@amber-hub/ui'
import { ImagePlus } from '@amber-hub/ui/icons'
import { BODY_MAX_LENGTH, TITLE_MAX_LENGTH, type Page, type PageChanges } from '../shared/types'
import type { NotesApi } from './notesApi'
import { pageTitle } from './pageTree'
import { insertBlocks, pictureMarkdown, uploadPlaceholder, withoutPlaceholders } from './pictures'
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
  // A picture still uploading isn't part of the page yet.
  const changes = { title: title.value.trim(), body: withoutPlaceholders(body.value) }
  if (autosave.status.value === 'saved' && isStored(changes, props.page)) return
  autosave.change(changes)
})

function isStored(fields: Required<PageChanges>, stored: Page): boolean {
  return fields.title === stored.title && fields.body === stored.body
}

// A newer version from elsewhere, say from an MCP tool, goes into the fields as long as nothing
// was changed in them. Otherwise what's typed here stays, and is what gets saved.
watch(
  () => props.page,
  (latest, before) => {
    const fields = { title: title.value.trim(), body: body.value }
    if (autosave.status.value !== 'saved' || !isStored(fields, before)) return
    if (latest.title !== before.title) title.value = latest.title
    if (latest.body !== before.body) body.value = latest.body
  },
)

const writer = ref<HTMLElement | null>(null)
const picker = ref<HTMLInputElement | null>(null)

const isPicture = (file: File) => file.type.startsWith('image/')

/**
 * Puts the pictures where the cursor is, each first as an "Uploading…" line that becomes the
 * picture once it's stored.
 */
async function addPictures(files: File[]): Promise<void> {
  const pictures = files.filter(isPicture)
  if (pictures.length < files.length) {
    toast.show({ message: 'Only pictures can go into a page.', variant: 'warning' })
  }
  if (pictures.length === 0) return

  const textarea = writer.value?.querySelector('textarea')
  const start = textarea?.selectionStart ?? body.value.length
  const end = textarea?.selectionEnd ?? start
  const placeholders = pictures.map((file) => uploadPlaceholder(file.name))
  const { text, cursor } = insertBlocks(body.value, start, end, placeholders)
  body.value = text
  await nextTick()
  textarea?.focus()
  textarea?.setSelectionRange(cursor, cursor)

  await Promise.all(
    pictures.map(async (file, index) => {
      const placeholder = placeholders[index]!
      try {
        const url = await props.api.uploadPicture(file)
        body.value = body.value.replace(placeholder, pictureMarkdown(file.name, url))
      } catch (error) {
        body.value = body.value.replace(`${placeholder}\n`, '').replace(placeholder, '')
        const tooLarge = (error as { errorCode?: string }).errorCode === 'APP_FILE_TOO_LARGE'
        toast.show({
          message: tooLarge
            ? `“${file.name}” is over 10 MB, too large to add.`
            : `“${file.name}” couldn’t be added. Try again.`,
          variant: 'error',
        })
      }
    }),
  )
}

function onPick(): void {
  const files = [...(picker.value?.files ?? [])]
  if (picker.value) picker.value.value = ''
  void addPictures(files)
}

function onPaste(event: ClipboardEvent): void {
  const files = [...(event.clipboardData?.files ?? [])]
  if (!files.some(isPicture)) return
  event.preventDefault()
  void addPictures(files)
}

function onDragOver(event: DragEvent): void {
  // Saying yes to a drag of files is what lets them drop here.
  if (event.dataTransfer?.types.includes('Files')) event.preventDefault()
}

function onDrop(event: DragEvent): void {
  const files = [...(event.dataTransfer?.files ?? [])]
  if (files.length === 0) return
  event.preventDefault()
  void addPictures(files)
}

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
