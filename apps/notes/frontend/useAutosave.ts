import { computed, ref, type ComputedRef } from 'vue'

export type SaveStatus = 'saved' | 'unsaved' | 'saving' | 'failed'

export interface Autosave<T> {
  status: ComputedRef<SaveStatus>
  /** Notes a new value; it's saved once the changes pause. */
  change: (value: T) => void
  /** Saves any unsaved value now. True once everything is saved. */
  flush: () => Promise<boolean>
  /** Stops the timers; an unsaved value stays unsaved. */
  stop: () => void
}

export interface AutosaveOptions {
  /** How long the changes pause before a save. */
  delay?: number
  /** How long after a failed save it tries again. */
  retryDelay?: number
}

/**
 * Saves the latest value a moment after the changes stop, one save at a time. A failed save
 * keeps the value and tries again, so nothing typed is dropped while the connection is down.
 */
export function useAutosave<T>(
  save: (value: T) => Promise<void>,
  { delay = 800, retryDelay = 5000 }: AutosaveOptions = {},
): Autosave<T> {
  let unsaved: { value: T } | null = null
  let inFlight: Promise<void> | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  const dirty = ref(false)
  const saving = ref(false)
  const failed = ref(false)

  function schedule(ms: number): void {
    clearTimeout(timer)
    timer = setTimeout(() => void flush(), ms)
  }

  function change(value: T): void {
    unsaved = { value }
    dirty.value = true
    schedule(delay)
  }

  async function flush(): Promise<boolean> {
    clearTimeout(timer)
    for (;;) {
      if (inFlight) {
        await inFlight
        continue
      }
      if (!unsaved) return !failed.value
      const { value } = unsaved
      unsaved = null
      saving.value = true
      inFlight = save(value)
        .then(
          () => {
            failed.value = false
            dirty.value = unsaved !== null
          },
          () => {
            failed.value = true
            // A newer value replaces this one; otherwise this one is still to be saved.
            unsaved ??= { value }
          },
        )
        .finally(() => {
          inFlight = null
          saving.value = false
        })
      await inFlight
      if (failed.value) {
        schedule(retryDelay)
        return false
      }
    }
  }

  const status = computed<SaveStatus>(() => {
    if (failed.value) return 'failed'
    if (saving.value) return 'saving'
    return dirty.value ? 'unsaved' : 'saved'
  })

  return { status, change, flush, stop: () => clearTimeout(timer) }
}
