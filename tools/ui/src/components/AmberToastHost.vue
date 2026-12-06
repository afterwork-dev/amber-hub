<script setup lang="ts">
import { provide, ref } from 'vue'
import AmberToast from './AmberToast.vue'
import { MAX_TOASTS, toastKey, type AmberToastOptions } from './useToast'

export interface AmberToastHostProps {
  // Accessible name of the live region that holds the toasts.
  label?: string
}

withDefaults(defineProps<AmberToastHostProps>(), { label: 'Notifications' })

interface Entry {
  id: number
  options: AmberToastOptions
}

const toasts = ref<Entry[]>([])
let nextId = 1

function dismiss(id: number) {
  toasts.value = toasts.value.filter((toast) => toast.id !== id)
}

provide(toastKey, {
  show(options) {
    const id = nextId++
    // Newest at the bottom; a fourth closes the oldest.
    toasts.value = [...toasts.value, { id, options }].slice(-MAX_TOASTS)
    return id
  },
  dismiss,
})

function onAction(entry: Entry) {
  entry.options.action?.onClick()
  dismiss(entry.id)
}
</script>

<template>
  <slot />
  <TransitionGroup
    tag="div"
    name="amber-toast"
    class="amber-toast-region"
    role="region"
    :aria-label="label"
    aria-live="polite"
  >
    <AmberToast
      v-for="entry in toasts"
      :key="entry.id"
      :variant="entry.options.variant"
      :action-label="entry.options.action?.label"
      :close-label="entry.options.closeLabel"
      @close="dismiss(entry.id)"
      @action="onAction(entry)"
    >
      {{ entry.options.message }}
    </AmberToast>
  </TransitionGroup>
</template>
