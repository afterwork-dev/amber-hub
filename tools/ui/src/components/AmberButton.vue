<script setup lang="ts">
import { computed, type Component } from 'vue'
import AmberSpinner from './AmberSpinner.vue'

export interface AmberButtonProps {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'md' | 'sm'
  disabled?: boolean
  loading?: boolean
  type?: 'button' | 'submit' | 'reset'
  href?: string
  to?: string | Record<string, unknown>
  as?: string | Component
  leadingIcon?: Component
  trailingIcon?: Component
  surface?: 'canvas' | 'base' | 'card' | 'raised'
  iconOnlyOnPhone?: boolean
}

const props = withDefaults(defineProps<AmberButtonProps>(), {
  variant: 'secondary',
  size: 'md',
  disabled: false,
  loading: false,
  type: 'button',
  href: undefined,
  to: undefined,
  as: undefined,
  leadingIcon: undefined,
  trailingIcon: undefined,
  surface: 'card',
  iconOnlyOnPhone: false,
})

const emit = defineEmits<{ click: [event: MouseEvent] }>()

const isLink = computed(
  () => props.href !== undefined || props.to !== undefined || props.as !== undefined,
)
const inactive = computed(() => props.disabled || props.loading)

// What the root renders: a button, an anchor, or the `as` component (such as a router link),
// which only receives the given `to` and `href`. A disabled or loading `as` link is a bare
// anchor, because the component may navigate before this button's click handler runs.
const tag = computed(() => {
  if (!isLink.value) return 'button'
  return props.as && !inactive.value ? props.as : 'a'
})
const linkProps = computed(() => {
  if (!isLink.value || props.disabled) return {}
  if (props.as) {
    if (inactive.value) return {}
    return {
      ...(props.to !== undefined && { to: props.to }),
      ...(props.href !== undefined && { href: props.href }),
    }
  }
  const href = props.href ?? (typeof props.to === 'string' ? props.to : undefined)
  return href === undefined ? {} : { href }
})
const iconSize = computed(() => (props.size === 'sm' ? 16 : 20))

function onClick(event: MouseEvent) {
  if (inactive.value) {
    // Stops a link from navigating and a submit or reset button from acting while loading.
    if (isLink.value || props.type !== 'button') event.preventDefault()
    return
  }
  emit('click', event)
}
</script>

<template>
  <component
    :is="tag"
    v-bind="linkProps"
    :type="isLink ? undefined : type"
    :disabled="!isLink && disabled ? true : undefined"
    :aria-disabled="isLink && disabled ? 'true' : undefined"
    :tabindex="isLink && disabled ? -1 : undefined"
    :aria-busy="loading ? 'true' : undefined"
    class="amber-button"
    :class="[
      `amber-button--${variant}`,
      {
        'amber-button--sm': size === 'sm',
        'amber-button--loading': loading,
        'amber-button--disabled': disabled,
        'amber-button--on-raised': surface === 'raised',
        'amber-button--icon-only-on-phone': iconOnlyOnPhone && leadingIcon,
      },
    ]"
    @click="onClick"
  >
    <component
      :is="leadingIcon"
      v-if="leadingIcon"
      class="amber-button__icon"
      aria-hidden="true"
      :size="iconSize"
    />
    <span class="amber-button__label"><slot /></span>
    <component
      :is="trailingIcon"
      v-if="trailingIcon"
      class="amber-button__icon amber-button__icon--trailing"
      aria-hidden="true"
      :size="iconSize"
    />
    <AmberSpinner
      v-if="loading"
      class="amber-button__spinner"
      :delay="false"
      :size="size === 'sm' ? 16 : 20"
      :on-accent="variant === 'primary'"
      aria-hidden="true"
    />
  </component>
</template>
