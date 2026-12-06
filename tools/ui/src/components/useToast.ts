import { inject, type InjectionKey } from 'vue'

export type AmberToastVariant = 'neutral' | 'success' | 'info' | 'warning' | 'error'

export interface AmberToastAction {
  label: string
  onClick: () => void
}

export interface AmberToastOptions {
  message: string
  variant?: AmberToastVariant
  action?: AmberToastAction
  closeLabel?: string
}

export interface AmberToaster {
  // Shows a toast and returns its id. A fourth toast closes the oldest.
  show: (options: AmberToastOptions) => number
  // Closes a toast early. Unknown or already closed ids are ignored.
  dismiss: (id: number) => void
}

export const toastKey: InjectionKey<AmberToaster> = Symbol('amber-toast')

export const TOAST_DURATION = 5000
export const MAX_TOASTS = 3

// Neutral, success and info close after 5s; warning, error and toasts with an action stay.
export function toastDuration(variant: AmberToastVariant, hasAction: boolean): number | false {
  if (hasAction || variant === 'warning' || variant === 'error') return false
  return TOAST_DURATION
}

// Returns the toaster. Call it in setup below an <AmberToastHost>.
export function useToast(): AmberToaster {
  const toaster = inject(toastKey, undefined)
  if (!toaster) throw new Error('useToast() needs an <AmberToastHost> above this component')
  return toaster
}
