<template>
  <article class="notes-view">
    <amber-page-header :title="pageTitle(page)">
      <template v-if="showBack" #leading>
        <amber-icon-button :icon="ArrowLeft" ariaLabel="Back to pages" @click="emit('back')" />
      </template>
      <template #actions>
        <amber-button :leading-icon="Pencil" @click="emit('edit')">Edit</amber-button>
        <amber-menu>
          <template #trigger="{ props: trigger }">
            <amber-icon-button v-bind="trigger" :icon="EllipsisVertical" ariaLabel="Page actions" />
          </template>
          <amber-menu-item :icon="FilePlus" @select="emit('new-subpage')"
            >New subpage</amber-menu-item
          >
          <amber-menu-separator />
          <amber-menu-item destructive :icon="Trash2" @select="emit('delete')">
            Delete page
          </amber-menu-item>
        </amber-menu>
      </template>
    </amber-page-header>

    <amber-markdown v-if="page.body.trim()" class="notes-view__body" :source="page.body" />
    <amber-empty-state
      v-else
      :icon="FileText"
      title="This page is empty"
      description="Edit it to write something."
    />
  </article>
</template>

<script setup lang="ts">
import {
  AmberButton,
  AmberEmptyState,
  AmberIconButton,
  AmberMarkdown,
  AmberMenu,
  AmberMenuItem,
  AmberMenuSeparator,
  AmberPageHeader,
} from '@amber-hub/ui'
import {
  ArrowLeft,
  EllipsisVertical,
  FilePlus,
  FileText,
  Pencil,
  Trash2,
} from '@amber-hub/ui/icons'
import type { Page } from '../shared/types'
import { pageTitle } from './pageTree'

defineProps<{ page: Page; showBack: boolean }>()

const emit = defineEmits<{ edit: []; 'new-subpage': []; delete: []; back: [] }>()
</script>
