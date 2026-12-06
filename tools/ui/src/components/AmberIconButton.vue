<script setup lang="ts">
import { computed, warn, watch, type Component } from 'vue'

export interface AmberIconButtonProps {
  icon: Component
  ariaLabel: string
  size?: 'md' | 'sm'
  dot?: boolean
  disabled?: boolean
  href?: string
  to?: string | Record<string, unknown>
  as?: string | Component
}

const props = withDefaults(defineProps<AmberIconButtonProps>(), {
  size: 'md',
  dot: false,
  disabled: false,
  href: undefined,
  to: undefined,
  as: undefined,
})

const emit = defineEmits<{ click: [event: MouseEvent] }>()

watch(
  () => props.ariaLabel,
  (label) => {
    if (typeof label !== 'string' || label.trim() === '') {
      warn('AmberIconButton requires a non-empty aria-label')
    }
  },
  { immediate: true },
)

// As in AmberButton: with href, to or as it is a link. A disabled `as` link renders a bare anchor,
// because the component may navigate before this button's click handler runs.
const isLink = computed(
  () => props.href !== undefined || props.to !== undefined || props.as !== undefined,
)
const tag = computed(() => {
  if (!isLink.value) return 'button'
  return props.as && !props.disabled ? props.as : 'a'
})
const linkProps = computed(() => {
  if (!isLink.value || props.disabled) return {}
  if (props.as) {
    return {
      ...(props.to !== undefined && { to: props.to }),
      ...(props.href !== undefined && { href: props.href }),
    }
  }
  const href = props.href ?? (typeof props.to === 'string' ? props.to : undefined)
  return href === undefined ? {} : { href }
})

function onClick(event: MouseEvent) {
  if (props.disabled) {
    if (isLink.value) event.preventDefault()
    return
  }
  emit('click', event)
}
</script>

<template>
  <component
    :is="tag"
    v-bind="linkProps"
    :type="isLink ? undefined : 'button'"
    class="amber-icon-button"
    :class="{
      'amber-icon-button--sm': size === 'sm',
      'amber-icon-button--disabled': isLink && disabled,
    }"
    :aria-label="ariaLabel"
    :disabled="!isLink && disabled ? true : undefined"
    :aria-disabled="isLink && disabled ? 'true' : undefined"
    :tabindex="isLink && disabled ? -1 : undefined"
    @click="onClick"
  >
    <component :is="icon" aria-hidden="true" :size="size === 'sm' ? 16 : 20" />
    <span v-if="dot" class="amber-icon-button__dot" aria-hidden="true" />
  </component>
</template>
