<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { CircleAlert, CircleCheck, CircleX, Info, X } from '../icons'
import AmberButton from './AmberButton.vue'
import { toastDuration, type AmberToastVariant } from './useToast'

export interface AmberToastProps {
  variant?: AmberToastVariant
  actionLabel?: string
  closeLabel?: string
  // Milliseconds until it closes itself, or false to stay. By default it follows the spec.
  duration?: number | false
}

const props = withDefaults(defineProps<AmberToastProps>(), {
  variant: 'neutral',
  actionLabel: undefined,
  closeLabel: 'Close',
  duration: undefined,
})

const emit = defineEmits<{ close: []; action: [] }>()

const icons = { success: CircleCheck, warning: CircleAlert, error: CircleX, info: Info }
const icon = computed(() => (props.variant === 'neutral' ? undefined : icons[props.variant]))
const role = computed(() =>
  props.variant === 'warning' || props.variant === 'error' ? 'alert' : undefined,
)
const timeout = computed(() =>
  props.duration === undefined ? toastDuration(props.variant, !!props.actionLabel) : props.duration,
)

// The timer pauses while hovered, while focus is inside, and while the page is hidden.
const root = ref<HTMLElement>()
const hovered = ref(false)
const focused = ref(false)
const pageHidden = ref(typeof document !== 'undefined' && document.visibilityState === 'hidden')
const paused = computed(() => hovered.value || focused.value || pageHidden.value)

let remaining = 0
let startedAt = 0
let timer: ReturnType<typeof setTimeout> | undefined

function stop() {
  if (timer === undefined) return
  clearTimeout(timer)
  timer = undefined
  remaining -= Date.now() - startedAt
}

function start() {
  if (timer !== undefined || timeout.value === false || paused.value) return
  startedAt = Date.now()
  timer = setTimeout(
    () => {
      timer = undefined
      emit('close')
    },
    Math.max(remaining, 0),
  )
}

function reset() {
  if (timer !== undefined) clearTimeout(timer)
  timer = undefined
  remaining = timeout.value === false ? 0 : timeout.value
  start()
}

watch(paused, (value) => (value ? stop() : start()))
watch(timeout, reset)

function onVisibility() {
  pageHidden.value = document.visibilityState === 'hidden'
}

onMounted(() => {
  document.addEventListener('visibilitychange', onVisibility)
  reset()
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVisibility)
  if (timer !== undefined) clearTimeout(timer)
  timer = undefined
})

function onFocusOut(event: FocusEvent) {
  const next = event.relatedTarget as Node | null
  if (!next || !root.value?.contains(next)) focused.value = false
}

function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  event.stopPropagation()
  emit('close')
}
</script>

<template>
  <div
    ref="root"
    :class="`amber-toast amber-toast--${variant}`"
    :role="role"
    @mouseenter="hovered = true"
    @mouseleave="hovered = false"
    @focusin="focused = true"
    @focusout="onFocusOut"
    @keydown="onKeydown"
  >
    <component :is="icon" v-if="icon" class="amber-toast__icon" aria-hidden="true" :size="24" />
    <div class="amber-toast__message"><slot /></div>
    <AmberButton
      v-if="actionLabel"
      class="amber-toast__action"
      variant="ghost"
      size="sm"
      @click="emit('action')"
    >
      {{ actionLabel }}
    </AmberButton>
    <button
      type="button"
      class="amber-toast__close"
      :aria-label="closeLabel"
      @click="emit('close')"
    >
      <X aria-hidden="true" :size="16" />
    </button>
  </div>
</template>
