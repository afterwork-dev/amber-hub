<script setup lang="ts">
import { computed, useSlots, type Component } from 'vue'
import { useField } from './useField'

export interface AmberTextFieldProps {
  modelValue?: string
  type?: 'text' | 'email' | 'password' | 'number' | 'date'
  label?: string
  ariaLabel?: string
  hint?: string
  error?: string
  disabled?: boolean
  placeholder?: string
  leadingIcon?: Component
  prefix?: string
  suffix?: string
  id?: string
}

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<AmberTextFieldProps>(), {
  modelValue: '',
  type: 'text',
  label: undefined,
  ariaLabel: undefined,
  hint: undefined,
  error: undefined,
  disabled: false,
  placeholder: undefined,
  leadingIcon: undefined,
  prefix: undefined,
  suffix: undefined,
  id: undefined,
})

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const { controlId, hasError, hintId, errorId, describedBy } = useField('AmberTextField', props)

const slots = useSlots()
const prefixId = computed(() => `${controlId.value}-prefix`)
const suffixId = computed(() => `${controlId.value}-suffix`)
// A field has a leading icon or a prefix, not both; the icon wins.
const showPrefix = computed(() => Boolean(props.prefix) && !props.leadingIcon)
const hasEnd = computed(() => Boolean(props.suffix) || Boolean(slots.trailing))
// The suffix and trailing control sit over the input's end, so the text has to stop before them:
// end offset (6px beside a 36px trailing button, 16px otherwise) + suffix + gap + button + 8px.
// A suffix is a short unit such as "€" or "kg", so its width in ch is close enough.
const endPadding = computed(() => {
  if (!hasEnd.value) return undefined
  const trailing = Boolean(slots.trailing)
  const parts = [trailing ? '6px' : 'var(--amber-space-4)']
  if (props.suffix) parts.push(`${props.suffix.length}ch`)
  if (props.suffix && trailing) parts.push('var(--amber-space-2)')
  if (trailing) parts.push('36px')
  parts.push('var(--amber-space-2)')
  return `calc(${parts.join(' + ')})`
})
// The prefix sits over the input's start: 16px + prefix + 8px before the text. Like a suffix,
// it's a short sign or unit such as "×" or "#", so its width in ch is close enough.
const startPadding = computed(() =>
  showPrefix.value
    ? `calc(var(--amber-space-4) + ${props.prefix!.length}ch + var(--amber-space-2))`
    : undefined,
)

const inputStyle = computed(() => {
  const style: Record<string, string> = {}
  if (startPadding.value) style.paddingLeft = startPadding.value
  if (endPadding.value) style.paddingRight = endPadding.value
  return Object.keys(style).length ? style : undefined
})

const inputDescribedBy = computed(
  () =>
    [
      showPrefix.value ? prefixId.value : '',
      props.suffix ? suffixId.value : '',
      describedBy.value ?? '',
    ]
      .filter(Boolean)
      .join(' ') || undefined,
)

function onInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLInputElement).value)
}
</script>

<template>
  <div
    class="amber-text-field"
    :class="[
      $attrs.class,
      {
        'amber-text-field--error': hasError,
        'amber-text-field--disabled': disabled,
      },
    ]"
    :style="$attrs.style as string"
  >
    <label v-if="label" class="amber-field__label" :for="controlId">{{ label }}</label>
    <div class="amber-field__box">
      <component
        :is="leadingIcon"
        v-if="leadingIcon"
        class="amber-text-field__icon"
        aria-hidden="true"
        :size="20"
      />
      <span v-if="showPrefix" :id="prefixId" class="amber-text-field__prefix">{{ prefix }}</span>
      <input
        v-bind="{ ...$attrs, class: undefined, style: undefined }"
        :id="controlId"
        class="amber-text-field__input"
        :type="type"
        :value="modelValue"
        :placeholder="placeholder"
        :disabled="disabled"
        :aria-label="!label && ariaLabel ? ariaLabel : undefined"
        :aria-describedby="inputDescribedBy"
        :aria-invalid="hasError ? 'true' : undefined"
        :style="inputStyle"
        @input="onInput"
      />
      <div
        v-if="hasEnd"
        class="amber-text-field__end"
        :class="{ 'amber-text-field__end--trailing': $slots.trailing }"
      >
        <span v-if="suffix" :id="suffixId" class="amber-text-field__suffix">{{ suffix }}</span>
        <slot name="trailing" />
      </div>
    </div>
    <p v-if="hint" :id="hintId" class="amber-field__hint">{{ hint }}</p>
    <p v-if="hasError" :id="errorId" class="amber-field__error">{{ error }}</p>
  </div>
</template>
