<template>
  <div class="notes-list">
    <amber-page-header title="Notes">
      <template #actions>
        <amber-icon-button
          v-if="compact"
          :icon="Plus"
          ariaLabel="New page"
          @click="emit('create')"
        />
        <amber-button v-else variant="primary" :leading-icon="Plus" @click="emit('create')">
          New page
        </amber-button>
      </template>
    </amber-page-header>

    <amber-text-field
      v-if="pages.length > 0"
      v-model="filter"
      :leading-icon="Search"
      ariaLabel="Filter pages by title"
      placeholder="Filter by title"
    />

    <div class="notes-list__pages">
      <amber-loading-state v-if="loading" label="Loading pages…" />
      <div v-else-if="error" class="amber-flex amber-flex-column amber-gap-4">
        <amber-status-message variant="error">{{ error }}</amber-status-message>
        <div>
          <amber-button @click="emit('retry')">Try again</amber-button>
        </div>
      </div>
      <amber-empty-state
        v-else-if="pages.length === 0"
        :icon="NotebookPen"
        title="No pages yet"
        description="Start with a new page."
      />
      <p v-else-if="filter.trim() && matches.length === 0" class="amber-m-0 amber-text-muted">
        No page title matches “{{ filter.trim() }}”.
      </p>
      <amber-tree
        v-else
        v-model:expanded="expanded"
        :items="filter.trim() ? matches : tree"
        :active-id="activeId"
        ariaLabel="Pages"
        @select="emit('select', $event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  AmberButton,
  AmberEmptyState,
  AmberIconButton,
  AmberLoadingState,
  AmberPageHeader,
  AmberStatusMessage,
  AmberTextField,
  AmberTree,
} from '@amber-hub/ui'
import { NotebookPen, Plus, Search } from '@amber-hub/ui/icons'
import type { PageSummary } from '../shared/types'
import { buildTree, filterPages } from './pageTree'

const props = defineProps<{
  pages: PageSummary[]
  loading: boolean
  error: string | null
  activeId: string | null
  /** Beside a page there's only room for an icon to start a new one. */
  compact: boolean
}>()

const emit = defineEmits<{ select: [id: string]; create: []; retry: [] }>()

const expanded = defineModel<string[]>('expanded', { required: true })
const filter = defineModel<string>('filter', { required: true })

const tree = computed(() => buildTree(props.pages))
const matches = computed(() => filterPages(props.pages, filter.value))
</script>
