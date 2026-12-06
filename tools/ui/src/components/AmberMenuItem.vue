<script setup lang="ts">
import { computed, inject, type Component } from 'vue'
import { Check } from '../icons'
import { menuContextKey } from './menu'

export interface AmberMenuItemProps {
  type?: 'item' | 'checkbox' | 'radio'
  checked?: boolean
  icon?: Component
  caption?: string
  disabled?: boolean
  destructive?: boolean
}

const props = withDefaults(defineProps<AmberMenuItemProps>(), {
  type: 'item',
  checked: false,
  icon: undefined,
  caption: undefined,
  disabled: false,
  destructive: false,
})

const emit = defineEmits<{
  select: [event: MouseEvent]
  'update:checked': [value: boolean]
}>()

const menu = inject(menuContextKey, undefined)

const role = computed(() =>
  props.type === 'checkbox'
    ? 'menuitemcheckbox'
    : props.type === 'radio'
      ? 'menuitemradio'
      : 'menuitem',
)
const checkable = computed(() => props.type !== 'item')

function onClick(event: MouseEvent) {
  if (props.disabled) return
  // Close first, so focus is back on the trigger before a handler opens e.g. a dialog, which
  // then returns focus there too.
  menu?.close()
  if (props.type === 'checkbox') emit('update:checked', !props.checked)
  else if (props.type === 'radio' && !props.checked) emit('update:checked', true)
  emit('select', event)
}
</script>

<template>
  <div
    class="amber-menu__item"
    :class="{
      'amber-menu__item--destructive': destructive,
      'amber-menu__item--disabled': disabled,
    }"
    :role="role"
    tabindex="-1"
    :aria-checked="checkable ? (checked ? 'true' : 'false') : undefined"
    :aria-disabled="disabled ? 'true' : undefined"
    @click="onClick"
  >
    <component :is="icon" v-if="icon" class="amber-menu__item-icon" aria-hidden="true" :size="20" />
    <span class="amber-menu__item-label"><slot /></span>
    <span v-if="caption" class="amber-menu__item-caption">{{ caption }}</span>
    <Check
      v-if="checkable && checked"
      class="amber-menu__item-check"
      aria-hidden="true"
      :size="20"
    />
  </div>
</template>
