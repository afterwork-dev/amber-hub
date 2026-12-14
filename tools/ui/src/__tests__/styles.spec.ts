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

  it('places a text field prefix 16px from the start, muted and centred', () => {
    const start = css.indexOf('.amber-text-field__prefix {')
    expect(start).toBeGreaterThanOrEqual(0)
    const rule = css.slice(start, css.indexOf('}', start))
    expect(rule).toContain('left: var(--amber-space-4)')
    expect(rule).toContain('color: var(--amber-text-muted)')
    expect(rule).toContain('transform: translateY(-50%)')
  })

  it('gives the text area the text input look, and grows it from a hidden copy of its text', () => {
    const rule = (selector: string) => {
      const start = css.indexOf(`${selector} {`)
      expect(start).toBeGreaterThanOrEqual(0)
      return css.slice(start, css.indexOf('}', start))
    }
    expect(rule('.amber-text-area__box')).toContain('grid-template-columns: minmax(0, 1fr)')
    const shared = rule('.amber-text-area__input,\n.amber-text-area__box::after')
    expect(shared).toContain('grid-area: 1 / 1')
    expect(shared).toContain('padding: 12px var(--amber-space-4)')
    expect(shared).toContain('border: 1px solid var(--amber-raised)')
    expect(shared).toContain('border-radius: var(--amber-radius-md)')
    expect(shared).toContain('white-space: pre-wrap')
    expect(shared).toContain('overflow-wrap: break-word')
    expect(rule('.amber-text-area__input')).toContain('resize: vertical')
    expect(rule('.amber-text-area--auto-grow .amber-text-area__box::after')).toContain(
      "content: attr(data-value) ' '",
    )
    expect(rule('.amber-text-area--auto-grow .amber-text-area__input')).toContain('resize: none')
    expect(css).toContain(
      '.amber-text-area__input:focus-visible,\n.amber-text-area.amber-is-focus .amber-text-area__input {',
    )
  })

  it('styles Markdown under .amber-markdown, before the utilities', () => {
    const rule = (selector: string) => {
      const start = css.indexOf(`${selector} {`)
      expect(start).toBeGreaterThanOrEqual(0)
      return css.slice(start, css.indexOf('}', start))
    }
    expect(rule('.amber-markdown')).toContain('color: var(--amber-text-secondary)')
    expect(rule('.amber-markdown h2')).toContain('font-size: 28px')
    expect(rule('.amber-markdown a')).toContain('text-decoration-color: var(--amber-border)')
    expect(rule('.amber-markdown pre')).toContain('overflow-x: auto')
    expect(rule('.amber-markdown img')).toContain('max-width: 100%')
    expect(rule('.amber-markdown__table')).toContain('overflow-x: auto')
    expect(rule('.amber-markdown__task--done')).toContain('background: var(--amber-accent-500)')
    expect(css.indexOf('.amber-markdown {')).toBeLessThan(css.indexOf('.amber-grid {'))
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
