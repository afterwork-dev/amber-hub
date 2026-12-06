<script setup lang="ts">
import { ref } from 'vue'
import { AmberButton, AmberToast, useToast, type AmberToastOptions } from '@amber-hub/ui'

const toaster = useToast()

const variants = ['neutral', 'success', 'info', 'warning', 'error'] as const
const samples: Record<(typeof variants)[number], string> = {
  neutral: 'Link copied',
  success: 'Entry saved',
  info: 'Sync runs again in 5 minutes',
  warning: 'You are close to this month’s budget',
  error: 'Couldn’t save the entry. Try again.',
}

const undone = ref(0)
let counter = 0

function show(options: AmberToastOptions) {
  counter += 1
  toaster.show({ ...options, message: `${options.message} (${counter})` })
}
</script>

<template>
  <h2 class="section-heading">Variants</h2>
  <div class="toast-list">
    <AmberToast v-for="variant in variants" :key="variant" :variant="variant" :duration="false">
      {{ samples[variant] }}
    </AmberToast>
    <AmberToast variant="success" action-label="Undo" :duration="false">Entry deleted</AmberToast>
    <AmberToast :duration="false">
      A longer message wraps onto a second line instead of being truncated, so nothing is lost.
    </AmberToast>
  </div>

  <h2 class="section-heading">Live</h2>
  <div class="row">
    <AmberButton
      v-for="variant in variants"
      :key="variant"
      @click="show({ message: samples[variant], variant })"
    >
      Show {{ variant }}
    </AmberButton>
    <AmberButton
      @click="
        show({
          message: 'Entry deleted',
          variant: 'success',
          action: { label: 'Undo', onClick: () => undone++ },
        })
      "
    >
      Show with action
    </AmberButton>
  </div>
  <p class="result">Undo clicked: {{ undone }}</p>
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

.toast-list {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--amber-space-2);
}

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--amber-space-4);
}

.result {
  margin: var(--amber-space-4) 0 0;
}
</style>
