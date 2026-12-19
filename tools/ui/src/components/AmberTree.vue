<script setup lang="ts">
import { computed } from 'vue'
import AmberTreeNode from './AmberTreeNode.vue'
import type { AmberTreeItem } from './tree'

export interface AmberTreeProps {
  items: readonly AmberTreeItem[]
  /** The entry shown as the current one. */
  activeId?: string | null
  /** Names the list for assistive technology. */
  ariaLabel?: string
}

const props = withDefaults(defineProps<AmberTreeProps>(), {
  activeId: null,
  ariaLabel: undefined,
})

/** Ids of the entries whose children show. Entries without children ignore it. */
const expanded = defineModel<string[]>('expanded', { default: () => [] })

const emit = defineEmits<{ select: [id: string] }>()

const expandedSet = computed<ReadonlySet<string>>(() => new Set(expanded.value))

// A list with no nesting at all, such as filter results, needs no room for chevrons.
const flat = computed(() => props.items.every((item) => !item.children?.length))

function toggle(id: string): void {
  expanded.value = expandedSet.value.has(id)
    ? expanded.value.filter((entry) => entry !== id)
    : [...expanded.value, id]
}
</script>

<template>
  <ul class="amber-tree" :class="{ 'amber-tree--flat': flat }" :aria-label="props.ariaLabel">
    <AmberTreeNode
      v-for="item in props.items"
      :key="item.id"
      :item="item"
      :level="0"
      :active-id="props.activeId"
      :expanded="expandedSet"
      @select="emit('select', $event)"
      @toggle="toggle"
    />
  </ul>
</template>
