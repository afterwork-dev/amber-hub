import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8')
const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '')

describe('styles.css', () => {
  it('starts every class selector with amber-', () => {
    const classes = [...withoutComments.matchAll(/\.(?![0-9])([\w-]+)/g)].map((match) => match[1])
    expect(classes.length).toBeGreaterThan(0)
    expect(classes.filter((name) => !name?.startsWith('amber-'))).toEqual([])
  })

  it('has no raw colour values', () => {
    // The dialog scrim is the one literal colour (docs/amberui.md §4.8 has no token for it).
    const withoutScrim = withoutComments.replace(/\.amber-dialog::backdrop\s*\{[^}]*\}/, '')
    expect(withoutScrim).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/)
  })

  it('has the button, icon button and spinner rules and a reduced-motion block', () => {
    expect(css).toContain('.amber-button')
    expect(css).toContain('.amber-icon-button')
    expect(css).toContain('.amber-icon-button--sm {\n  width: 36px;\n  height: 36px;\n}')
    expect(css).toContain('.amber-icon-button--sm::before')
    expect(css).toContain('.amber-button__spinner')
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
  })

  it('shrinks an icon-only-on-phone button to its icon only inside a phone-size shell', () => {
    const scope = '.amber-app-shell--phone .amber-button--icon-only-on-phone'
    expect(css).toContain(`${scope} {\n  width: var(--amber-space-12);\n  padding: 0;\n}`)
    expect(css).toContain(`${scope}.amber-button--sm {\n  width: 36px;\n}`)
    expect(css).toContain(`${scope} .amber-button__label {\n  position: absolute;`)
    expect(css).toContain(`${scope} .amber-button__icon--trailing {\n  display: none;\n}`)
    expect(withoutComments).not.toMatch(/@media[^{]*\(max-width[^{]*\{[^}]*icon-only-on-phone/)
    expect(css.indexOf(scope)).toBeLessThan(
      css.lastIndexOf('@media (prefers-reduced-motion: reduce)'),
    )
  })
})
