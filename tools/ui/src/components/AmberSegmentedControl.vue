<script setup lang="ts" generic="T extends string | number">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  useAttrs,
  useTemplateRef,
  warn,
  watch,
  type Component,
} from 'vue'
import AmberSelect from './AmberSelect.vue'
import { PHONE_QUERY, useMediaQuery } from './media'

export interface AmberSegmentedItem<T extends string | number = string | number> {
  value: T
  label?: string
  icon?: Component
  ariaLabel?: string
  disabled?: boolean
}

export interface AmberSegmentedControlProps<T extends string | number = string | number> {
  items: AmberSegmentedItem<T>[]
  modelValue?: T
  ariaLabel?: string
  size?: 'md' | 'sm'
  block?: boolean
  disabled?: boolean
  selectOnPhone?: boolean
}

const props = withDefaults(defineProps<AmberSegmentedControlProps<T>>(), {
  modelValue: undefined,
  ariaLabel: undefined,
  size: 'md',
  block: false,
  disabled: false,
  selectOnPhone: false,
})

const emit = defineEmits<{ 'update:modelValue': [value: T] }>()

const attrs = useAttrs()

watch(
  () => [props.ariaLabel, attrs['aria-labelledby']],
  ([ariaLabel, labelledBy]) => {
    if (!ariaLabel && !labelledBy) {
      warn('AmberSegmentedControl requires an aria-label or an aria-labelledby')
    }
  },
  { immediate: true },
)

watch(
  () => props.items,
  (items) => {
    if (items.length < 2 || items.length > 5) {
      warn('AmberSegmentedControl takes two to five items; use AmberSelect for more')
    }
    if (items.some((item) => !item.label && !item.ariaLabel)) {
      warn('AmberSegmentedControl icon-only segments require an ariaLabel')
    }
  },
  { immediate: true },
)

const iconSize = computed(() => (props.size === 'sm' ? 16 : 20))
const isDisabled = (item: AmberSegmentedItem<T>) => props.disabled || !!item.disabled
const selectedIndex = computed(() =>
  props.items.findIndex((item) => item.value === props.modelValue),
)

// Only one segment is in the tab order: the selected one, or the first enabled one when the
// selection is missing or disabled.
const tabStop = computed(() => {
  const selected = props.items[selectedIndex.value]
  if (selected && !isDisabled(selected)) return selectedIndex.value
  return props.items.findIndex((item) => !isDisabled(item))
})

function select(item: AmberSegmentedItem<T>) {
  if (isDisabled(item) || item.value === props.modelValue) return
  emit('update:modelValue', item.value)
}

const root = useTemplateRef<HTMLElement>('root')

// With selectOnPhone, phone-width viewports get a select instead, because the labels of four or
// five segments don't fit there.
const phone = useMediaQuery(PHONE_QUERY)
const asSelect = computed(() => props.selectOnPhone && phone.value)
const selectItems = computed(() =>
  props.items.map((item) => ({
    value: item.value,
    label: item.label ?? item.ariaLabel ?? String(item.value),
    disabled: item.disabled,
  })),
)

const selectValue = computed(() => props.modelValue as T | undefined)

function onSelectChange(value: T) {
  const item = props.items.find((candidate) => candidate.value === value)
  if (item) select(item)
}

// Read in DOM order: a v-for template ref array doesn't promise the items' order.
const segments = () => [
  ...(root.value?.querySelectorAll<HTMLButtonElement>(':scope > .amber-segmented__segment') ?? []),
]

// Arrow keys move to the next or previous enabled segment and select it, wrapping at the ends.
function onKeydown(event: KeyboardEvent, index: number) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
  if (!step) return
  const count = props.items.length
  for (let offset = 1; offset < count; offset++) {
    const next = (((index + step * offset) % count) + count) % count
    const item = props.items[next]
    if (item && !isDisabled(item)) {
      event.preventDefault()
      segments()[next]?.focus()
      select(item)
      return
    }
  }
}

// The selected fill is one element that slides between segments, positioned from the selected
// segment's box. It animates for selection changes only, not on mount or when boxes resize.
const indicator = ref<{ left: number; width: number }>()
const animated = ref(false)

function measure() {
  const segment = segments()[selectedIndex.value]
  indicator.value = segment ? { left: segment.offsetLeft, width: segment.offsetWidth } : undefined
}

watch(
  () => props.modelValue,
  () => (animated.value = true),
)

let observer: ResizeObserver | undefined

// Fonts loading, a resize or new items change the segment boxes, so re-measure without animating.
function observe() {
  if (!observer) return
  observer.disconnect()
  if (root.value) observer.observe(root.value)
  for (const segment of segments()) observer.observe(segment)
}

watch([selectedIndex, () => props.size, () => props.block], measure, { flush: 'post' })
watch(
  [() => props.items, asSelect],
  () => {
    animated.value = false
    measure()
    observe()
  },
  { flush: 'post' },
)

onMounted(() => {
  measure()
  if (typeof ResizeObserver === 'undefined') return
  observer = new ResizeObserver(() => {
    animated.value = false
    measure()
  })
  observe()
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <AmberSelect
    v-if="asSelect"
    :items="selectItems"
    :model-value="selectValue"
    :aria-label="ariaLabel"
    :disabled="disabled"
    @update:model-value="onSelectChange"
  />
  <div
    v-else
    ref="root"
    role="radiogroup"
    class="amber-segmented"
    :class="{
      'amber-segmented--sm': size === 'sm',
      'amber-segmented--block': block,
      'amber-segmented--animated': animated,
    }"
    :aria-label="ariaLabel"
    :aria-disabled="disabled ? 'true' : undefined"
  >
    <span
      v-if="indicator"
      class="amber-segmented__indicator"
      aria-hidden="true"
      :style="{ width: `${indicator.width}px`, transform: `translateX(${indicator.left}px)` }"
    ></span>
    <button
      v-for="(item, index) in items"
      :key="item.value"
      type="button"
      role="radio"
      class="amber-segmented__segment"
      :class="{
        'amber-segmented__segment--selected': index === selectedIndex,
        'amber-segmented__segment--icon-only': !item.label,
      }"
      :aria-checked="index === selectedIndex ? 'true' : 'false'"
      :aria-label="item.ariaLabel"
      :disabled="isDisabled(item) || undefined"
      :tabindex="index === tabStop ? 0 : -1"
      @click="select(item)"
      @keydown="onKeydown($event, index)"
    >
      <component
        :is="item.icon"
        v-if="item.icon"
        class="amber-segmented__icon"
        aria-hidden="true"
        :size="iconSize"
      />
      <span v-if="item.label" class="amber-segmented__label" :data-label="item.label">
        <span class="amber-segmented__label-text">{{ item.label }}</span>
      </span>
    </button>
  </div>
</template>
