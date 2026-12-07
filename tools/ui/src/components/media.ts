import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

/** Viewport widths below this are phone size, like the table's hideBelow 'phone' (4.15). */
export const PHONE_QUERY = '(max-width: 767.98px)'

/**
 * Whether a media query matches, kept up to date. False where `matchMedia` doesn't exist (tests,
 * server rendering), so components fall back to their wide layout.
 */
export function useMediaQuery(query: string): Ref<boolean> {
  const matches = ref(false)
  let list: MediaQueryList | undefined
  const update = () => (matches.value = list?.matches ?? false)

  onMounted(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    list = window.matchMedia(query)
    update()
    list.addEventListener('change', update)
  })
  onBeforeUnmount(() => list?.removeEventListener('change', update))

  return matches
}
