import { onBeforeUnmount, onMounted } from 'vue'

/**
 * Calls back whenever the user returns to the app: from another tab or app, or from a window
 * beside this one (which only moves the focus, so the page was visible all along).
 */
export function useOnReturn(callback: () => void): void {
  const onReturn = () => {
    if (document.visibilityState === 'visible') callback()
  }
  onMounted(() => {
    window.addEventListener('focus', onReturn)
    document.addEventListener('visibilitychange', onReturn)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('focus', onReturn)
    document.removeEventListener('visibilitychange', onReturn)
  })
}
