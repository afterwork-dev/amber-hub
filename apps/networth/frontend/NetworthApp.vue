<template>
  <div class="networth-shell amber-flex amber-flex-column" :style="{ height: `${height}px` }">
    <AmberPageHeader title="Net Worth" class="amber-mb-6">
      <template #actions>
        <AmberButton variant="primary" :leading-icon="Plus" @click="openMonth(null)">
          New
        </AmberButton>
      </template>
    </AmberPageHeader>

    <main class="networth-content amber-grow amber-pb-6">
      <networth-dashboard
        :entries="entries"
        :loading="loading"
        :error="loadError"
        @retry="loadEntries"
        @select="openMonth"
      />
    </main>

    <month-dialog
      v-model="dialogOpen"
      :month="editedMonth"
      :entries="entries"
      :error="saveError"
      :saving="saving"
      @save="onSave"
      @delete="askDelete"
    />

    <confirm-dialog
      :model-value="pendingDelete !== null"
      :title="`Delete ${pendingDelete ? formatMonth(pendingDelete) : ''}?`"
      :message="deleteMessage"
      confirm-text="Delete"
      :busy="deleting"
      :error="deleteError"
      @update:model-value="pendingDelete = null"
      @confirm="onDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { AmberButton, AmberPageHeader, useToast } from '@amber-hub/ui'
import { Plus } from '@amber-hub/ui/icons'
import type { MonthEntryInput } from '../shared/types'
import ConfirmDialog from './ConfirmDialog.vue'
import MonthDialog from './MonthDialog.vue'
import NetworthDashboard from './NetworthDashboard.vue'
import { formatMonth } from './monthLabel'
import { entriesOf } from './monthSummary'
import { useAvailableHeight } from './useAvailableHeight'
import { useDeleteMonth } from './useDeleteMonth'
import { useEntryList } from './useEntryList'
import { useSaveMonth } from './useSaveMonth'

const props = defineProps<{ host: Element }>()

const { height, stop } = useAvailableHeight(props.host)
const {
  entries,
  loading,
  error: loadError,
  loadEntries,
  replaceMonth,
  removeMonth,
} = useEntryList()
const { saving, error: saveError, saveMonth } = useSaveMonth()
const { deleting, error: deleteError, deleteMonth } = useDeleteMonth()

const dialogOpen = ref(false)
const editedMonth = ref<string | null>(null)
const pendingDelete = ref<string | null>(null)
const toast = useToast()

const deleteMessage = computed(() => {
  if (!pendingDelete.value) return ''

  const count = entriesOf(entries.value, pendingDelete.value).length
  const noun = count === 1 ? 'entry' : 'entries'
  return `All ${count} ${noun} of this month will be deleted. This cannot be undone.`
})

function confirm(message: string): void {
  toast.show({ message, variant: 'success' })
}

function openMonth(month: string | null): void {
  saveError.value = null
  editedMonth.value = month
  dialogOpen.value = true
}

async function onSave(month: string, monthEntries: MonthEntryInput[]): Promise<void> {
  const stored = await saveMonth(month, monthEntries)
  if (!stored) return

  replaceMonth(month, stored)
  dialogOpen.value = false
  confirm('Month saved')
}

function askDelete(month: string): void {
  deleteError.value = null
  pendingDelete.value = month
}

async function onDelete(): Promise<void> {
  const month = pendingDelete.value
  if (!month || !(await deleteMonth(month))) return

  removeMonth(month)
  pendingDelete.value = null
  dialogOpen.value = false
  confirm('Month deleted')
}

onMounted(loadEntries)
onUnmounted(stop)
</script>
