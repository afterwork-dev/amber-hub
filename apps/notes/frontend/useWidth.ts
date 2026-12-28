import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

/** The element's width, kept up to date while it's mounted. 0 until it has been laid out. */
export function useWidth(element: Ref<HTMLElement | null>): Ref<number> {
  const width = ref(0)
  let observer: ResizeObserver | null = null

  onMounted(() => {
    if (!element.value) return
    width.value = element.value.getBoundingClientRect().width
    observer = new ResizeObserver(([entry]) => {
      if (entry) width.value = entry.contentRect.width
    })
    observer.observe(element.value)
  })

  onBeforeUnmount(() => observer?.disconnect())

  return width
}
