<script setup lang="ts" generic="T extends string | number">
import { computed } from 'vue'
import { ChevronDown } from '../icons'
import { useField } from './useField'

export interface AmberSelectItem<T extends string | number> {
  value: T
  label: string
  disabled?: boolean
}

export interface AmberSelectProps<T extends string | number = string | number> {
  items: AmberSelectItem<T>[]
  modelValue?: T | null
  label?: string
  placeholder?: string
  ariaLabel?: string
  hint?: string
  error?: string
  disabled?: boolean
  id?: string
}

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<AmberSelectProps<T>>(), {
  modelValue: undefined,
  label: undefined,
  placeholder: undefined,
  ariaLabel: undefined,
  hint: undefined,
  error: undefined,
  disabled: false,
  id: undefined,
})

const emit = defineEmits<{ 'update:modelValue': [value: T] }>()

const { controlId, hasError, hintId, errorId, describedBy } = useField('AmberSelect', props)

const selectedIndex = computed(() =>
  props.items.findIndex((item) => item.value === props.modelValue),
)
// With a placeholder and no matching value, the placeholder option is the one shown.
const showingPlaceholder = computed(() => Boolean(props.placeholder) && selectedIndex.value === -1)

function onChange(event: Event) {
  const offset = props.placeholder ? 1 : 0
  const item = props.items[(event.target as HTMLSelectElement).selectedIndex - offset]
  if (item) emit('update:modelValue', item.value)
}
</script>

<template>
  <div
    class="amber-select"
    :class="[
      $attrs.class,
      {
        'amber-select--error': hasError,
        'amber-select--disabled': disabled,
        'amber-select--placeholder': showingPlaceholder,
      },
    ]"
    :style="$attrs.style as string"
  >
    <label v-if="label" class="amber-field__label" :for="controlId">{{ label }}</label>
    <div class="amber-field__box">
      <select
        v-bind="{ ...$attrs, class: undefined, style: undefined }"
        :id="controlId"
        class="amber-select__control"
        :value="showingPlaceholder ? '' : modelValue"
        :disabled="disabled"
        :aria-label="!label && ariaLabel ? ariaLabel : undefined"
        :aria-describedby="describedBy"
        :aria-invalid="hasError ? 'true' : undefined"
        @change="onChange"
      >
        <option v-if="placeholder" value="" disabled>
          {{ placeholder }}
        </option>
        <option
          v-for="item in items"
          :key="item.value"
          :value="item.value"
          :disabled="item.disabled"
        >
          {{ item.label }}
        </option>
      </select>
      <ChevronDown class="amber-select__chevron" aria-hidden="true" :size="20" />
    </div>
    <p v-if="hint" :id="hintId" class="amber-field__hint">{{ hint }}</p>
    <p v-if="hasError" :id="errorId" class="amber-field__error">{{ error }}</p>
  </div>
</template>
