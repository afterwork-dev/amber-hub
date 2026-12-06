import type { InjectionKey } from 'vue'

// What AmberMenu gives the items inside its panel. Items rendered outside a menu (e.g. a static
// preview in the gallery) get no context and only emit their own events.
export interface AmberMenuContext {
  // Closes the menu and moves focus back to the trigger.
  close: () => void
}

export const menuContextKey: InjectionKey<AmberMenuContext> = Symbol('AmberMenu')

// The items arrow keys, Home, End and typeahead move through: every menu item that isn't disabled.
export const enabledItemSelector =
  ':is([role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]):not([aria-disabled="true"])'

// docs/amberui.md §4.13: 8px from the trigger, and the panel stays 8px inside the viewport.
export const MENU_OFFSET = 8
export const MENU_MIN_WIDTH = 200
export const MENU_MAX_WIDTH = 320

export interface MenuPlacementInput {
  trigger: { top: number; bottom: number; left: number; right: number }
  panel: { width: number; height: number }
  viewport: { width: number; height: number }
  rtl?: boolean
}

// Opens below the trigger, aligned to its start; flips above when there isn't room below and
// there is more room above, and to the end when it would overflow the inline end. Always stays
// within the viewport.
export function placeMenu({ trigger, panel, viewport, rtl = false }: MenuPlacementInput) {
  const gap = MENU_OFFSET
  const roomBelow = viewport.height - trigger.bottom - gap * 2
  const roomAbove = trigger.top - gap * 2
  const above = panel.height > roomBelow && roomAbove > roomBelow
  let top = above ? trigger.top - gap - panel.height : trigger.bottom + gap

  const startAligned = rtl ? trigger.right - panel.width : trigger.left
  const endAligned = rtl ? trigger.left : trigger.right - panel.width
  const fits = (left: number) => left >= gap && left + panel.width <= viewport.width - gap
  let left = fits(startAligned) || !fits(endAligned) ? startAligned : endAligned

  left = Math.max(gap, Math.min(left, viewport.width - gap - panel.width))
  top = Math.max(gap, Math.min(top, viewport.height - gap - panel.height))
  return { top, left, placement: above ? ('top' as const) : ('bottom' as const) }
}
