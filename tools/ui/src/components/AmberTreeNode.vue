<script setup lang="ts">
import { computed } from 'vue'
import { ChevronRight } from '../icons'
import type { AmberTreeItem } from './tree'

// One row of an AmberTree and, while it's expanded, the rows nested under it. Internal: the
// tree owns the state and passes it down.
const props = defineProps<{
  item: AmberTreeItem
  level: number
  activeId: string | null
  expanded: ReadonlySet<string>
}>()

const emit = defineEmits<{ select: [id: string]; toggle: [id: string] }>()

const hasChildren = computed(() => (props.item.children?.length ?? 0) > 0)
const isExpanded = computed(() => hasChildren.value && props.expanded.has(props.item.id))
const isActive = computed(() => props.activeId === props.item.id)
</script>

<template>
  <li class="amber-tree__item">
    <div
      class="amber-tree__row"
      :class="{ 'amber-tree__row--active': isActive }"
      :style="{ '--amber-tree-level': level }"
    >
      <button
        v-if="hasChildren"
        type="button"
        class="amber-tree__toggle"
        :class="{ 'amber-tree__toggle--expanded': isExpanded }"
        :aria-expanded="isExpanded"
        :aria-label="`${isExpanded ? 'Collapse' : 'Expand'} ${item.label}`"
        @click="emit('toggle', item.id)"
      >
        <ChevronRight :size="16" aria-hidden="true" />
      </button>
      <span v-else class="amber-tree__spacer" aria-hidden="true" />
      <button
        type="button"
        class="amber-tree__label"
        :aria-current="isActive ? 'page' : undefined"
        @click="emit('select', item.id)"
      >
        <span class="amber-tree__title">{{ item.label }}</span>
        <span v-if="item.description" class="amber-tree__description">
          {{ item.description }}
        </span>
      </button>
    </div>
    <ul v-if="isExpanded" class="amber-tree__group" role="group">
      <AmberTreeNode
        v-for="child in item.children"
        :key="child.id"
        :item="child"
        :level="level + 1"
        :active-id="activeId"
        :expanded="expanded"
        @select="emit('select', $event)"
        @toggle="emit('toggle', $event)"
      />
    </ul>
  </li>
</template>
