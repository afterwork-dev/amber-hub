import type { VueWrapper } from '@vue/test-utils'
import { AmberButton } from '@amber-hub/ui'

/** The AmberButton whose label is `text`. */
export function button(wrapper: VueWrapper, text: string) {
  const found = wrapper
    .findAllComponents(AmberButton)
    .find((candidate) => candidate.text().trim() === text)

  if (!found) throw new Error(`no button labelled "${text}"`)
  return found
}

/** Whether the native <dialog> inside `wrapper` is open. */
export function dialogOpen(wrapper: VueWrapper): boolean {
  return wrapper.find('dialog').attributes('open') !== undefined
}
