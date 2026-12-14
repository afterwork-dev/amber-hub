import { getCurrentScope, onScopeDispose, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/authStore'
import { renewSession } from '../services/httpClient'

/**
 * How long before the access token runs out the Hub renews it. Long enough for a slow renewal to
 * finish first, so a request made just then (an app saving a note, say) never meets an expired
 * session.
 */
export const RENEW_BEFORE_EXPIRY_MS = 60_000

export interface UseSessionGuard {
  checkSession: () => Promise<void>
}

/**
 * Keeps the session alive while the Hub is open on screen, and sends the user to login once it
 * can't be. Apps call their backends without going through the Hub's HTTP client, so they can't
 * renew a session themselves; renewing ahead of expiry covers them too.
 */
export function useSessionGuard(): UseSessionGuard {
  const router = useRouter()
  const authStore = useAuthStore()

  function isDueForRenewal(): boolean {
    const expiresAt = authStore.accessExpiresAt
    return expiresAt === null || Date.now() >= expiresAt - RENEW_BEFORE_EXPIRY_MS
  }

  async function checkSession(): Promise<void> {
    if (!isDueForRenewal()) {
      return
    }

    if (authStore.canRenew && (await renewSession())) {
      return
    }

    // A failed early renewal leaves a session that still works; the next check tries again.
    if (!authStore.isAccessTokenExpired) {
      return
    }

    authStore.clearSession()
    if (router.currentRoute.value.meta.requiresAuth) {
      router.push({ name: 'login' })
    }
  }

  function handleVisibilityChange(): void {
    if (document.visibilityState === 'visible') {
      checkSession()
    }
  }

  window.addEventListener('focus', checkSession)
  document.addEventListener('visibilitychange', handleVisibilityChange)

  // Renews shortly before the access token runs out, as long as the Hub is on screen. A hidden
  // tab is left alone: it renews the moment it's shown again, through the listeners above.
  let renewalTimer: ReturnType<typeof setTimeout> | undefined
  watch(
    () => authStore.accessExpiresAt,
    (expiresAt) => {
      clearTimeout(renewalTimer)
      if (expiresAt === null) {
        return
      }
      const delay = Math.max(0, expiresAt - RENEW_BEFORE_EXPIRY_MS - Date.now())
      renewalTimer = setTimeout(() => {
        if (document.visibilityState === 'visible' && authStore.canRenew) {
          checkSession()
        }
      }, delay)
    },
    { immediate: true },
  )

  if (getCurrentScope()) {
    onScopeDispose(() => {
      clearTimeout(renewalTimer)
      window.removeEventListener('focus', checkSession)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    })
  }

  return { checkSession }
}
