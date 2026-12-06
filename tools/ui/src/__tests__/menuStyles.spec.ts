import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8')

describe('styles.css menu', () => {
  it('has the menu rules with the spec tokens', () => {
    for (const fragment of [
      '.amber-menu {',
      '.amber-menu__panel {',
      'min-width: 200px;',
      'max-width: 320px;',
      'max-height: 50vh;',
      'var(--amber-radius-md)',
      'var(--amber-elevation-2)',
      '.amber-menu__item {',
      'min-height: 44px;',
      '.amber-menu__item-icon',
      '.amber-menu__item-caption',
      '.amber-menu__item-check',
      '.amber-menu__item--destructive',
      '.amber-menu__item--disabled',
      '.amber-menu__separator',
      '.amber-menu__label',
      '@keyframes amber-menu-in',
    ]) {
      expect(css).toContain(fragment)
    }
  })

  it('turns off the menu animation under reduced motion', () => {
    const marker = '@media (prefers-reduced-motion: reduce)'
    expect(css.split(marker)).toHaveLength(2)
    expect(css.slice(css.lastIndexOf(marker))).toContain('.amber-menu__panel:popover-open')
  })
})
