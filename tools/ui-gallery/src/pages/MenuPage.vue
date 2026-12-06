<script setup lang="ts">
import { ref } from 'vue'
import {
  AmberButton,
  AmberIconButton,
  AmberMenu,
  AmberMenuGroup,
  AmberMenuItem,
  AmberMenuSeparator,
} from '@amber-hub/ui'
import {
  Archive,
  ChevronDown,
  Copy,
  Download,
  Ellipsis,
  LogOut,
  Pencil,
  Settings,
  Trash2,
  User,
} from '@amber-hub/ui/icons'

const lastAction = ref<string>()
const showArchived = ref(false)
const compact = ref(true)
const sort = ref<'name' | 'date' | 'amount'>('date')
const sorts = [
  { value: 'name', label: 'Name' },
  { value: 'date', label: 'Date' },
  { value: 'amount', label: 'Amount' },
] as const
const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

function act(action: string) {
  lastAction.value = action
}
</script>

<template>
  <h2 class="section-heading">Menus</h2>
  <div class="row">
    <AmberMenu>
      <template #trigger="{ props }">
        <!-- With v-bind, vue-tsc only matches the camelCase prop name (as in ButtonsPage). -->
        <!-- eslint-disable-next-line vue/attribute-hyphenation -->
        <AmberIconButton v-bind="props" :icon="Ellipsis" ariaLabel="Row actions" />
      </template>
      <AmberMenuItem :icon="Pencil" caption="R" @select="act('Rename')">Rename</AmberMenuItem>
      <AmberMenuItem :icon="Copy" @select="act('Duplicate')">Duplicate</AmberMenuItem>
      <AmberMenuItem :icon="Download" disabled>Export (soon)</AmberMenuItem>
      <AmberMenuItem :icon="Archive" @select="act('Archive')">Archive</AmberMenuItem>
      <AmberMenuSeparator />
      <AmberMenuItem :icon="Trash2" destructive @select="act('Delete')">Delete</AmberMenuItem>
    </AmberMenu>

    <AmberMenu>
      <template #trigger="{ props }">
        <AmberButton v-bind="props" :leading-icon="User" :trailing-icon="ChevronDown">
          Account
        </AmberButton>
      </template>
      <AmberMenuItem :icon="Settings" @select="act('Settings')">Settings</AmberMenuItem>
      <AmberMenuSeparator />
      <AmberMenuItem :icon="LogOut" @select="act('Sign out')">Sign out</AmberMenuItem>
    </AmberMenu>

    <AmberMenu>
      <template #trigger="{ props }">
        <AmberButton v-bind="props" :trailing-icon="ChevronDown">View</AmberButton>
      </template>
      <AmberMenuItem v-model:checked="showArchived" type="checkbox">Show archived</AmberMenuItem>
      <AmberMenuItem v-model:checked="compact" type="checkbox">Compact rows</AmberMenuItem>
      <AmberMenuSeparator />
      <AmberMenuGroup label="Sort by">
        <AmberMenuItem
          v-for="option in sorts"
          :key="option.value"
          type="radio"
          :checked="sort === option.value"
          @select="sort = option.value"
        >
          {{ option.label }}
        </AmberMenuItem>
      </AmberMenuGroup>
    </AmberMenu>

    <AmberMenu>
      <template #trigger="{ props }">
        <AmberButton v-bind="props" :trailing-icon="ChevronDown">Long list</AmberButton>
      </template>
      <AmberMenuItem v-for="month in months" :key="month" @select="act(month)">
        {{ month }}
      </AmberMenuItem>
    </AmberMenu>
  </div>
  <p class="result">
    Last action: {{ lastAction ?? '—' }} · Show archived: {{ showArchived }} · Compact:
    {{ compact }} · Sort: {{ sort }}
  </p>

  <h2 class="section-heading">Item states</h2>
  <div class="amber-menu__panel preview" role="menu" aria-label="Item states">
    <AmberMenuItem :icon="Pencil" caption="R">Default</AmberMenuItem>
    <AmberMenuItem :icon="Pencil" caption="R" class="amber-is-hover">Highlighted</AmberMenuItem>
    <AmberMenuItem :icon="Pencil" class="amber-is-hover amber-is-focus">
      Keyboard focus
    </AmberMenuItem>
    <AmberMenuItem :icon="Download" disabled>Disabled</AmberMenuItem>
    <AmberMenuItem :icon="Trash2" destructive>Destructive</AmberMenuItem>
    <AmberMenuSeparator />
    <AmberMenuGroup label="Checkable">
      <AmberMenuItem type="checkbox" checked>Checkbox on</AmberMenuItem>
      <AmberMenuItem type="checkbox">Checkbox off</AmberMenuItem>
      <AmberMenuItem type="radio" checked>Radio on</AmberMenuItem>
    </AmberMenuGroup>
  </div>

  <h2 class="section-heading">Flipping</h2>
  <p class="note">
    Near the inline end of the page, the menu aligns to its trigger's end. Near the bottom of the
    window, it opens above.
  </p>
  <div class="row row--end">
    <AmberMenu>
      <template #trigger="{ props }">
        <!-- With v-bind, vue-tsc only matches the camelCase prop name (as in ButtonsPage). -->
        <!-- eslint-disable-next-line vue/attribute-hyphenation -->
        <AmberIconButton v-bind="props" :icon="Ellipsis" ariaLabel="Edge actions" />
      </template>
      <AmberMenuItem :icon="Pencil" @select="act('Rename')">Rename</AmberMenuItem>
      <AmberMenuItem :icon="Trash2" destructive @select="act('Delete')">Delete</AmberMenuItem>
    </AmberMenu>
  </div>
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

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--amber-space-4);
}

.row--end {
  justify-content: flex-end;
}

.result,
.note {
  margin: var(--amber-space-4) 0 0;
}

.note {
  margin-bottom: var(--amber-space-4);
  color: var(--amber-text-secondary);
}

.preview {
  width: 240px;
}
</style>
