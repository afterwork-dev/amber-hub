<script lang="ts">
// useId() only counts within one Vue app, so a module counter keeps the ids unique across apps
// on the same page (as in useField.ts).
let menuCount = 0
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, useId, watch } from 'vue'
import {
  enabledItemSelector,
  MENU_MAX_WIDTH,
  MENU_MIN_WIDTH,
  menuContextKey,
  placeMenu,
} from './menu'

export interface AmberMenuTriggerProps {
  id: string
  'aria-haspopup': 'menu'
  'aria-expanded': 'true' | 'false'
  'aria-controls': string | undefined
  onClick: (event: MouseEvent) => void
  onKeydown: (event: KeyboardEvent) => void
}

const open = defineModel<boolean>({ default: false })

defineSlots<{
  trigger(props: { props: AmberMenuTriggerProps; open: boolean }): unknown
  default(): unknown
}>()

const baseId = `${useId()}-${menuCount++}`
const triggerId = `${baseId}-trigger`
const panelId = `${baseId}-menu`

const root = ref<HTMLElement>()
const panel = ref<HTMLElement>()

type FocusTarget = 'first' | 'last' | 'panel'
let pendingFocus: FocusTarget = 'panel'
let restoreFocus = false
let shown = false

function triggerElement(): HTMLElement | undefined {
  const element = root.value?.querySelector(`[id="${triggerId}"]`)
  return element instanceof HTMLElement ? element : undefined
}

function items(): HTMLElement[] {
  return panel.value ? [...panel.value.querySelectorAll<HTMLElement>(enabledItemSelector)] : []
}

function focusItem(item: HTMLElement | undefined) {
  if (item) item.focus()
  else panel.value?.focus()
}

function show(focus: FocusTarget = 'first') {
  pendingFocus = focus
  if (open.value) focusAfterOpen()
  else open.value = true
}

function close(returnFocus = true) {
  restoreFocus = returnFocus
  open.value = false
}

function focusAfterOpen() {
  const list = items()
  if (pendingFocus === 'first') focusItem(list[0])
  else if (pendingFocus === 'last') focusItem(list[list.length - 1])
  else panel.value?.focus()
}

function position() {
  const element = panel.value
  const trigger = triggerElement()
  if (!element || !trigger) return
  const triggerRect = trigger.getBoundingClientRect()
  const minWidth = Math.min(MENU_MAX_WIDTH, Math.max(MENU_MIN_WIDTH, triggerRect.width))
  element.style.minWidth = `${minWidth}px`
  const panelRect = element.getBoundingClientRect()
  const { top, left, placement } = placeMenu({
    trigger: triggerRect,
    panel: { width: panelRect.width, height: panelRect.height },
    viewport: { width: window.innerWidth, height: window.innerHeight },
    rtl: getComputedStyle(trigger).direction === 'rtl',
  })
  element.style.top = `${top}px`
  element.style.left = `${left}px`
  element.dataset.placement = placement
}

function onDocumentPointerdown(event: PointerEvent) {
  // composedPath() sees through open shadow roots, so a menu inside an app works too.
  if (root.value && !event.composedPath().includes(root.value)) close(false)
}

function onViewportChange() {
  position()
}

function addListeners() {
  document.addEventListener('pointerdown', onDocumentPointerdown, true)
  window.addEventListener('resize', onViewportChange)
  window.addEventListener('scroll', onViewportChange, { capture: true, passive: true })
}

function removeListeners() {
  document.removeEventListener('pointerdown', onDocumentPointerdown, true)
  window.removeEventListener('resize', onViewportChange)
  window.removeEventListener('scroll', onViewportChange, { capture: true })
}

async function openPanel() {
  await nextTick()
  const element = panel.value
  if (!element || !open.value) return
  if (!shown) element.showPopover()
  shown = true
  position()
  addListeners()
  focusAfterOpen()
}

function closePanel() {
  removeListeners()
  if (shown) panel.value?.hidePopover()
  shown = false
  if (restoreFocus) triggerElement()?.focus()
  restoreFocus = false
  pendingFocus = 'panel'
}

watch(open, (value) => (value ? openPanel() : closePanel()))

onMounted(() => {
  if (open.value) openPanel()
})

onBeforeUnmount(() => {
  removeListeners()
  if (shown) panel.value?.hidePopover()
  shown = false
})

function onTriggerClick(event: MouseEvent) {
  if (open.value) {
    close()
    return
  }
  // A click from Enter or Space has detail 0: highlight the first item, as for ↓. A pointer click
  // opens the menu with nothing highlighted.
  show(event.detail === 0 ? 'first' : 'panel')
}

function onTriggerKeydown(event: KeyboardEvent) {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  event.preventDefault()
  show(event.key === 'ArrowDown' ? 'first' : 'last')
}

const triggerProps = computed<AmberMenuTriggerProps>(() => ({
  id: triggerId,
  'aria-haspopup': 'menu',
  'aria-expanded': open.value ? 'true' : 'false',
  'aria-controls': open.value ? panelId : undefined,
  onClick: onTriggerClick,
  onKeydown: onTriggerKeydown,
}))

function labelOf(item: HTMLElement) {
  const label = item.querySelector('.amber-menu__item-label') ?? item
  return (label.textContent ?? '').trim().toLocaleLowerCase()
}

function onPanelKeydown(event: KeyboardEvent) {
  const list = items()
  const current = list.indexOf(event.target as HTMLElement)
  const move = (index: number) => {
    event.preventDefault()
    focusItem(list[(index + list.length) % list.length])
  }

  switch (event.key) {
    case 'ArrowDown':
      return list.length ? move(current + 1) : event.preventDefault()
    case 'ArrowUp':
      return list.length ? move(current < 0 ? -1 : current - 1) : event.preventDefault()
    case 'Home':
      return list.length ? move(0) : event.preventDefault()
    case 'End':
      return list.length ? move(-1) : event.preventDefault()
    case 'Enter':
    case ' ':
      event.preventDefault()
      if (current >= 0) list[current]?.click()
      return
    case 'Escape':
      // Stop it here so a surrounding dialog doesn't close too.
      event.preventDefault()
      event.stopPropagation()
      close()
      return
    case 'Tab':
      // Leave the default in place: from the trigger, Tab moves on past the menu.
      triggerElement()?.focus()
      close(false)
      return
  }

  if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const letter = event.key.toLocaleLowerCase()
    if (letter.trim() === '') return
    for (let step = 1; step <= list.length; step++) {
      const item = list[(current + step + list.length) % list.length]
      if (item && labelOf(item).startsWith(letter)) {
        event.preventDefault()
        item.focus()
        return
      }
    }
  }
}

// The pointer highlights what it's over, using focus, so pointer and keyboard share one highlight.
function onPanelPointermove(event: PointerEvent) {
  const target = event.target as HTMLElement
  const item = target.closest<HTMLElement>(
    '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]',
  )
  const active = (panel.value?.getRootNode() as Document | ShadowRoot).activeElement
  if (item && item.matches(enabledItemSelector)) {
    if (active !== item) item.focus({ preventScroll: true })
  } else if (active !== panel.value) {
    panel.value?.focus({ preventScroll: true })
  }
}

function onPanelPointerleave() {
  if (open.value) panel.value?.focus({ preventScroll: true })
}

provide(menuContextKey, { close: () => close() })

defineExpose({ show, close })
</script>

<template>
  <span ref="root" class="amber-menu">
    <slot name="trigger" :props="triggerProps" :open="open" />
    <div
      :id="panelId"
      ref="panel"
      class="amber-menu__panel"
      popover="manual"
      role="menu"
      tabindex="-1"
      :aria-labelledby="triggerId"
      @keydown="onPanelKeydown"
      @pointermove="onPanelPointermove"
      @pointerleave="onPanelPointerleave"
    >
      <slot />
    </div>
  </span>
</template>
