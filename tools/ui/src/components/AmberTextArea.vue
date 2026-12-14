<script setup lang="ts">
import { useField } from './useField'

export interface AmberTextAreaProps {
  modelValue?: string
  label?: string
  ariaLabel?: string
  hint?: string
  error?: string
  disabled?: boolean
  placeholder?: string
  /** Lines of text the field shows before it scrolls, or before it grows with autoGrow. */
  rows?: number
  /** Grow with the text instead of scrolling inside the field, so a long text scrolls with the page. */
  autoGrow?: boolean
  id?: string
}

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<AmberTextAreaProps>(), {
  modelValue: '',
  label: undefined,
  ariaLabel: undefined,
  hint: undefined,
  error: undefined,
  disabled: false,
  placeholder: undefined,
  rows: 4,
  autoGrow: false,
  id: undefined,
})

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const { controlId, hasError, hintId, errorId, describedBy } = useField('AmberTextArea', props)

function onInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLTextAreaElement).value)
}
</script>

<template>
  <div
    class="amber-text-area"
    :class="[
      $attrs.class,
      {
        'amber-text-area--auto-grow': autoGrow,
        'amber-text-area--error': hasError,
        'amber-text-area--disabled': disabled,
      },
    ]"
    :style="$attrs.style as string"
  >
    <label v-if="label" class="amber-field__label" :for="controlId">{{ label }}</label>
    <!-- With autoGrow, the box's ::after holds a hidden copy of the text that sizes the grid cell
         the textarea shares, so the field is always as tall as its text, without measuring. -->
    <div class="amber-text-area__box" :data-value="autoGrow ? modelValue : undefined">
      <textarea
        v-bind="{ ...$attrs, class: undefined, style: undefined }"
        :id="controlId"
        class="amber-text-area__input"
        :value="modelValue"
        :rows="rows"
        :placeholder="placeholder"
        :disabled="disabled"
        :aria-label="!label && ariaLabel ? ariaLabel : undefined"
        :aria-describedby="describedBy"
        :aria-invalid="hasError ? 'true' : undefined"
        @input="onInput"
      ></textarea>
    </div>
    <p v-if="hint" :id="hintId" class="amber-field__hint">{{ hint }}</p>
    <p v-if="hasError" :id="errorId" class="amber-field__error">{{ error }}</p>
  </div>
</template>
