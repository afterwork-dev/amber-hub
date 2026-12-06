import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8')

describe('styles.css toast', () => {
  it('has the toast rules', () => {
    for (const selector of [
      '.amber-toast-region {',
      '.amber-toast {',
      '.amber-toast__icon',
      '.amber-toast__message',
      '.amber-toast__action',
      '.amber-toast__close',
      '.amber-toast-enter-from',
      '.amber-toast-leave-to',
      'max-width: min(480px, calc(100% - 32px))',
      'calc(var(--amber-space-6) + env(safe-area-inset-bottom, 0px))',
      'var(--amber-elevation-2)',
      'var(--amber-radius-md)',
      'translateY(8px)',
      'opacity var(--amber-duration-normal)',
      'opacity var(--amber-duration-fast)',
    ]) {
      expect(css).toContain(selector)
    }
  })

  it('sits before the reduced-motion block', () => {
    const marker = '@media (prefers-reduced-motion: reduce)'
    expect(css.lastIndexOf('.amber-toast')).toBeLessThan(css.lastIndexOf(marker))
  })
})
