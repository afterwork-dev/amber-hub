import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { effectScope, type EffectScope } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { RENEW_BEFORE_EXPIRY_MS, useSessionGuard as createSessionGuard } from '../useSessionGuard'
import { useAuthStore } from '../../stores/authStore'

const push = vi.fn()
const currentRoute = { value: { meta: { requiresAuth: true } } }
vi.mock('vue-router', () => ({
  useRouter: () => ({ push, currentRoute }),
}))

vi.mock('../../services/httpClient', () => ({
  renewSession: vi.fn(),
}))

import { renewSession } from '../../services/httpClient'

function signInWith(overrides: { expiresIn: string; refreshExpiresIn: string }): void {
  useAuthStore().setSession({
    username: 'alice',
    token: 'jwt-token',
    expiresIn: overrides.expiresIn,
    refreshToken: 'refresh-token',
    refreshExpiresIn: overrides.refreshExpiresIn,
  })
}

// Each guard runs in its own scope, stopped after the test, so its listeners and timer can't
// reach into the next one.
const scopes: EffectScope[] = []
function useSessionGuard(): ReturnType<typeof createSessionGuard> {
  const scope = effectScope()
  scopes.push(scope)
  return scope.run(() => createSessionGuard())!
}

afterEach(() => {
  scopes.splice(0).forEach((scope) => scope.stop())
})

describe('useSessionGuard', () => {
  beforeEach(() => {
    window.localStorage.clear()
    setActivePinia(createPinia())
    push.mockClear()
    vi.mocked(renewSession).mockReset()
    currentRoute.value = { meta: { requiresAuth: true } }
  })

  it('does nothing when the access token is still valid', async () => {
    signInWith({ expiresIn: '15m', refreshExpiresIn: '7d' })

    const { checkSession } = useSessionGuard()
    await checkSession()

    expect(renewSession).not.toHaveBeenCalled()
    expect(push).not.toHaveBeenCalled()
    expect(useAuthStore().token).toBe('jwt-token')
  })

  it('renews and does not redirect when only the access token is expired', async () => {
    signInWith({ expiresIn: '-1s', refreshExpiresIn: '7d' })
    vi.mocked(renewSession).mockResolvedValue(true)

    const { checkSession } = useSessionGuard()
    await checkSession()

    expect(renewSession).toHaveBeenCalledTimes(1)
    expect(push).not.toHaveBeenCalled()
  })

  it('clears the session and redirects to login when both tokens are expired', async () => {
    signInWith({ expiresIn: '-1s', refreshExpiresIn: '-1s' })

    const { checkSession } = useSessionGuard()
    await checkSession()

    expect(renewSession).not.toHaveBeenCalled()
    expect(useAuthStore().token).toBeNull()
    expect(push).toHaveBeenCalledWith({ name: 'login' })
  })

  it('clears the session and redirects when there is no session at all and the route requires auth', async () => {
    const { checkSession } = useSessionGuard()
    await checkSession()

    expect(push).toHaveBeenCalledWith({ name: 'login' })
  })

  it('clears but does not redirect when there is no session and the current route does not require auth', async () => {
    currentRoute.value = { meta: { requiresAuth: false } }

    const { checkSession } = useSessionGuard()
    await checkSession()

    expect(push).not.toHaveBeenCalled()
  })

  it('clears and redirects when renewal itself fails despite an unexpired-looking refresh allowance', async () => {
    signInWith({ expiresIn: '-1s', refreshExpiresIn: '7d' })
    vi.mocked(renewSession).mockResolvedValue(false)

    const { checkSession } = useSessionGuard()
    await checkSession()

    expect(useAuthStore().token).toBeNull()
    expect(push).toHaveBeenCalledWith({ name: 'login' })
  })

  it('renews a token that runs out within the renewal margin', async () => {
    signInWith({ expiresIn: '30s', refreshExpiresIn: '7d' })
    vi.mocked(renewSession).mockResolvedValue(true)

    const { checkSession } = useSessionGuard()
    await checkSession()

    expect(renewSession).toHaveBeenCalledTimes(1)
    expect(push).not.toHaveBeenCalled()
  })

  it('keeps a session that still works when an early renewal fails', async () => {
    signInWith({ expiresIn: '30s', refreshExpiresIn: '7d' })
    vi.mocked(renewSession).mockResolvedValue(false)

    const { checkSession } = useSessionGuard()
    await checkSession()

    expect(useAuthStore().token).toBe('jwt-token')
    expect(push).not.toHaveBeenCalled()
  })

  describe('renewing ahead of expiry', () => {
    let visibility: DocumentVisibilityState

    beforeEach(() => {
      vi.useFakeTimers()
      visibility = 'visible'
      vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility)
      // A real renewal hands out a fresh token, which moves the expiry and re-arms the timer.
      vi.mocked(renewSession).mockImplementation(async () => {
        signInWith({ expiresIn: '15m', refreshExpiresIn: '7d' })
        return true
      })
    })

    afterEach(() => {
      vi.useRealTimers()
      vi.restoreAllMocks()
    })

    it('renews a minute before the access token runs out, and again after each renewal', async () => {
      signInWith({ expiresIn: '15m', refreshExpiresIn: '7d' })
      useSessionGuard()
      const untilRenewal = 15 * 60_000 - RENEW_BEFORE_EXPIRY_MS

      await vi.advanceTimersByTimeAsync(untilRenewal - 1)
      expect(renewSession).not.toHaveBeenCalled()

      await vi.advanceTimersByTimeAsync(1)
      expect(renewSession).toHaveBeenCalledTimes(1)

      await vi.advanceTimersByTimeAsync(untilRenewal)
      expect(renewSession).toHaveBeenCalledTimes(2)
      expect(push).not.toHaveBeenCalled()
    })

    it('leaves a hidden tab alone until it is shown again', async () => {
      signInWith({ expiresIn: '15m', refreshExpiresIn: '7d' })
      useSessionGuard()
      visibility = 'hidden'

      await vi.advanceTimersByTimeAsync(15 * 60_000)
      expect(renewSession).not.toHaveBeenCalled()

      visibility = 'visible'
      document.dispatchEvent(new Event('visibilitychange'))
      await vi.advanceTimersByTimeAsync(0)
      expect(renewSession).toHaveBeenCalledTimes(1)
      expect(push).not.toHaveBeenCalled()
    })

    it('stops its timer and listeners with the scope it runs in', async () => {
      signInWith({ expiresIn: '15m', refreshExpiresIn: '7d' })
      useSessionGuard()
      scopes.splice(0).forEach((scope) => scope.stop())

      await vi.advanceTimersByTimeAsync(15 * 60_000)
      window.dispatchEvent(new Event('focus'))
      await vi.advanceTimersByTimeAsync(0)
      expect(renewSession).not.toHaveBeenCalled()
    })

    it('sets no timer once signed out', async () => {
      signInWith({ expiresIn: '15m', refreshExpiresIn: '7d' })
      useSessionGuard()
      useAuthStore().clearSession()

      await vi.advanceTimersByTimeAsync(15 * 60_000)
      expect(renewSession).not.toHaveBeenCalled()
    })
  })
})
