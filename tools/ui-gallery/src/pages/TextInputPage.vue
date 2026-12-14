<script setup lang="ts">
import { ref } from 'vue'
import { AmberIconButton, AmberSelect, AmberTextArea, AmberTextField } from '@amber-hub/ui'
import { Diff, Search } from '@amber-hub/ui/icons'

const items = [
  { value: 'amber', label: 'Amber' },
  { value: 'copper', label: 'Copper' },
  { value: 'slate', label: 'Slate' },
]

const textStates = [
  { id: 'default', label: 'Default' },
  { id: 'focus', label: 'Focused', class: 'amber-is-focus' },
  { id: 'filled', label: 'Filled' },
  { id: 'disabled', label: 'Disabled' },
  { id: 'error', label: 'Error' },
  { id: 'hint', label: 'With hint' },
  { id: 'icon', label: 'With icon' },
] as const
const selectStates = textStates.filter((state) => state.id !== 'icon')

const textValues = ref<Record<string, string>>({
  default: '',
  focus: '',
  filled: 'hello@amber.example',
  disabled: 'Disabled value',
  error: 'not-an-email',
  hint: '',
  icon: '',
})
const amount = ref('1.234,56')
const quantity = ref('3')
const weight = ref('')
const signed = ref('-250,00')
const signedError = ref('12,5')
function flip(value: string) {
  return value.startsWith('-') ? value.slice(1) : `-${value}`
}

const areaStates = [
  { id: 'default', label: 'Default' },
  { id: 'focus', label: 'Focused', class: 'amber-is-focus' },
  { id: 'filled', label: 'Filled' },
  { id: 'disabled', label: 'Disabled' },
  { id: 'error', label: 'Error' },
  { id: 'hint', label: 'With hint' },
] as const
const areaValues = ref<Record<string, string>>({
  default: '',
  focus: '',
  filled: 'Bought 3 coins at the fair.\nThe dealer said the 1979 one is rarer than it looks.',
  disabled: 'Notes are read-only while the import runs.',
  error: '',
  hint: '',
})
const note = ref(
  [
    '# Compound interest',
    '',
    'Money grows on the money it already earned.',
    '',
    '- Rule of 72: years to double = 72 / rate',
    '- At 6%, that is about 12 years',
    '',
    'Long links wrap too: https://example.com/courses/personal-finance/lessons/compound-interest',
  ].join('\n'),
)

const locations = [
  { value: 'safe', label: 'Home safe' },
  { value: 'bank', label: 'Bank deposit box' },
  { value: 'vault', label: 'Vault' },
]
const location = ref<string | null>(null)
const placeholderError = ref<string | null>(null)
const placeholderDisabled = ref<string | null>(null)

const selectValues = ref<Record<string, string | undefined>>({
  default: undefined,
  focus: undefined,
  filled: 'copper',
  disabled: 'amber',
  error: undefined,
  hint: undefined,
})
</script>

<template>
  <h2 class="section-heading">Text input</h2>
  <div class="field-grid">
    <figure v-for="state in textStates" :key="state.id" class="field-cell">
      <AmberTextField
        v-model="textValues[state.id]"
        :label="state.label"
        :class="'class' in state ? state.class : undefined"
        :placeholder="state.id === 'default' ? 'Placeholder' : undefined"
        :disabled="state.id === 'disabled'"
        :error="state.id === 'error' ? 'Enter a valid email address' : undefined"
        :hint="state.id === 'hint' ? 'We never share your email' : undefined"
        :leading-icon="state.id === 'icon' ? Search : undefined"
      />
    </figure>
  </div>

  <h2 class="section-heading">Prefix, suffix and trailing control</h2>
  <div class="field-grid">
    <figure class="field-cell">
      <AmberTextField v-model="amount" label="Purchase value" suffix="€" inputmode="decimal" />
    </figure>
    <figure class="field-cell">
      <AmberTextField v-model="weight" label="Weight" suffix="kg" placeholder="0,0" />
    </figure>
    <figure class="field-cell">
      <AmberTextField
        v-model="signed"
        label="Amount"
        suffix="€"
        inputmode="decimal"
        hint="Negative amounts are liabilities"
      >
        <template #trailing>
          <AmberIconButton
            :icon="Diff"
            size="sm"
            ariaLabel="Switch between asset and liability"
            @click="signed = flip(signed)"
          />
        </template>
      </AmberTextField>
    </figure>
    <figure class="field-cell">
      <AmberTextField
        v-model="signedError"
        label="Amount"
        suffix="€"
        error="Enter an amount in euros, for example 1.234,56."
      >
        <template #trailing>
          <AmberIconButton
            :icon="Diff"
            size="sm"
            ariaLabel="Switch between asset and liability"
            @click="signedError = flip(signedError)"
          />
        </template>
      </AmberTextField>
    </figure>
    <figure class="field-cell">
      <AmberTextField model-value="250,00" label="Disabled" suffix="€" disabled />
    </figure>
    <figure class="field-cell">
      <AmberTextField v-model="quantity" label="Quantity" prefix="×" inputmode="decimal" />
    </figure>
  </div>

  <h2 class="section-heading">Multi-line</h2>
  <div class="field-grid">
    <figure v-for="state in areaStates" :key="state.id" class="field-cell">
      <AmberTextArea
        v-model="areaValues[state.id]"
        :label="state.label"
        :rows="3"
        :class="'class' in state ? state.class : undefined"
        :placeholder="state.id === 'default' ? 'What did you learn?' : undefined"
        :disabled="state.id === 'disabled'"
        :error="state.id === 'error' ? 'A note needs some text' : undefined"
        :hint="state.id === 'hint' ? 'Markdown works here' : undefined"
      />
    </figure>
  </div>

  <h2 class="section-heading">Multi-line that grows with its text</h2>
  <div class="area-wide">
    <AmberTextArea
      v-model="note"
      label="Note"
      :rows="6"
      auto-grow
      hint="Type past the last line: the field grows instead of scrolling."
    />
  </div>

  <h2 class="section-heading">Select</h2>
  <div class="field-grid">
    <figure v-for="state in selectStates" :key="state.id" class="field-cell">
      <AmberSelect
        v-model="selectValues[state.id]"
        :items="items"
        :label="state.label"
        :class="'class' in state ? state.class : undefined"
        :disabled="state.id === 'disabled'"
        :error="state.id === 'error' ? 'Choose a colour' : undefined"
        :hint="state.id === 'hint' ? 'You can change this later' : undefined"
      />
    </figure>
  </div>

  <h2 class="section-heading">Select placeholder</h2>
  <div class="field-grid">
    <figure class="field-cell">
      <AmberSelect
        v-model="location"
        label="Location"
        placeholder="Choose a location"
        :items="locations"
      />
    </figure>
    <figure class="field-cell">
      <AmberSelect
        v-model="placeholderError"
        label="Location"
        placeholder="Choose a location"
        :items="locations"
        error="A location is required."
      />
    </figure>
    <figure class="field-cell">
      <AmberSelect
        v-model="placeholderDisabled"
        label="Disabled"
        placeholder="Choose a location"
        :items="locations"
        disabled
      />
    </figure>
  </div>
  <p class="note">Location: {{ location ?? 'nothing chosen' }}</p>
</template>

<style scoped>
.section-heading {
  margin: var(--amber-space-8) 0 var(--amber-space-4);
  font-size: var(--amber-type-subheading-size);
  font-weight: var(--amber-type-subheading-weight);
  line-height: var(--amber-type-subheading-line-height);
}

.section-heading:first-child {
  margin-top: 0;
}

.field-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: var(--amber-space-6);
}

.field-cell {
  margin: 0;
}

.area-wide {
  max-width: 640px;
}

.note {
  margin: var(--amber-space-4) 0 0;
  color: var(--amber-text-secondary);
}
</style>
