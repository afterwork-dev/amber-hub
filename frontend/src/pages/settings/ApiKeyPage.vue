<template>
  <div class="amber-col-span-12">
    <div
      class="amber-flex amber-flex-wrap amber-items-center amber-justify-between amber-gap-4 amber-mb-6"
    >
      <h2 class="amber-type-subheading amber-text-primary amber-m-0">API Keys</h2>
      <AmberButton variant="primary" @click="openDialog">New</AmberButton>
    </div>

    <api-key-list
      :api-keys="apiKeys"
      :loading="listLoading"
      :error="listError"
      @retry="loadList"
      @delete="onDeleteRequest"
    />

    <new-api-key-dialog
      v-model="dialogOpen"
      :error="createError"
      :saving="saving"
      @create="onCreate"
    />

    <delete-api-key-dialog
      v-model="deleteDialogOpen"
      :api-key="keyToDelete"
      :deleting="deleting"
      :error="deleteError"
      @confirm="onConfirmDelete"
    />

    <api-key-reveal-dialog v-model="revealOpen" :api-key="createdKey ?? ''" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { AmberButton, useToast } from '@amber-hub/ui'
import ApiKeyList from '../../components/settings/ApiKeyList.vue'
import ApiKeyRevealDialog from '../../components/settings/ApiKeyRevealDialog.vue'
import DeleteApiKeyDialog from '../../components/settings/DeleteApiKeyDialog.vue'
import NewApiKeyDialog from '../../components/settings/NewApiKeyDialog.vue'
import { useApiKeyList } from '../../composables/useApiKeyList'
import { useCreateApiKey } from '../../composables/useCreateApiKey'
import { useDeleteApiKey } from '../../composables/useDeleteApiKey'
import type { ApiKeySummary, CreateApiKeyInput } from '../../services/apiKeyService'

const { saving, error: createError, create } = useCreateApiKey()
const {
  apiKeys,
  loading: listLoading,
  error: listError,
  load: loadList,
  add: addToList,
  remove: removeFromList,
} = useApiKeyList()
const { deleting, error: deleteError, remove: deleteKey } = useDeleteApiKey()

const toast = useToast()

const dialogOpen = ref(false)

const deleteDialogOpen = ref(false)
const keyToDelete = ref<ApiKeySummary | null>(null)

// The only place the plaintext key ever lives; closing the reveal dialog destroys it.
const createdKey = ref<string | null>(null)

const revealOpen = computed({
  get: () => createdKey.value !== null,
  set: (open: boolean) => {
    if (!open) createdKey.value = null
  },
})

onMounted(loadList)

function openDialog(): void {
  createError.value = null
  dialogOpen.value = true
}

async function onCreate(input: CreateApiKeyInput): Promise<void> {
  const created = await create(input)
  if (!created) return

  addToList(created)
  dialogOpen.value = false
  createdKey.value = created.key
  toast.show({ message: 'API key created' })
}

function onDeleteRequest(apiKey: ApiKeySummary): void {
  keyToDelete.value = apiKey
  deleteError.value = null
  deleteDialogOpen.value = true
}

async function onConfirmDelete(): Promise<void> {
  const target = keyToDelete.value
  if (!target) return

  const removed = await deleteKey(target.id)
  if (!removed) return

  removeFromList(target.id)
  deleteDialogOpen.value = false
  keyToDelete.value = null
  toast.show({ message: 'API key deleted' })
}
</script>
