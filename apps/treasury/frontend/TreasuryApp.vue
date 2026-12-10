<template>
  <div
    class="treasury-app amber-flex amber-flex-column amber-gap-6"
    :style="{ height: `${height}px` }"
  >
    <AmberPageHeader title="Treasury">
      <template #actions>
        <AmberButton variant="primary" @click="openDialog">New</AmberButton>
      </template>
    </AmberPageHeader>

    <entry-list :entries="entries" :loading="loading" :error="loadError" @retry="loadEntries" />

    <new-entry-dialog v-model="dialogOpen" :error="saveError" :saving="saving" @save="onSave" />
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { AmberButton, AmberPageHeader, useToast } from '@amber-hub/ui'
import type { NewEntryInput } from '../shared/types'
import EntryList from './EntryList.vue'
import NewEntryDialog from './NewEntryDialog.vue'
import { useAvailableHeight } from './useAvailableHeight'
import { useEntryList } from './useEntryList'
import { useSaveEntry } from './useSaveEntry'

const props = defineProps<{ host: Element }>()

const { height, stop } = useAvailableHeight(props.host)
const { entries, loading, error: loadError, loadEntries, addEntry } = useEntryList()
const { saving, error: saveError, saveEntry } = useSaveEntry()
const toast = useToast()

const dialogOpen = ref(false)

function openDialog(): void {
  saveError.value = null
  dialogOpen.value = true
}

async function onSave(entry: NewEntryInput): Promise<void> {
  const stored = await saveEntry(entry)
  if (!stored) return

  addEntry(stored)
  dialogOpen.value = false
  toast.show({ message: 'Entry saved', variant: 'success' })
}

onMounted(loadEntries)
onUnmounted(stop)
</script>
