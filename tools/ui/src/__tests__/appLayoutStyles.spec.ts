import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8')

function rule(selector: string, from = 0) {
  const start = css.indexOf(`${selector} {`, from)
  expect(start, selector).toBeGreaterThan(-1)
  return css.slice(start, css.indexOf('}', start))
}

function mediaBlock(query: string, containing: string) {
  const marker = `@media (${query}) {`
  let start = css.indexOf(marker)
  while (start > -1) {
    const end = css.indexOf('\n}\n', start)
    const block = css.slice(start, end)
    if (block.includes(containing)) return block
    start = css.indexOf(marker, end)
  }
  throw new Error(`no ${marker} block with ${containing}`)
}

describe('styles.css app layout pieces', () => {
  it('has a 12-column grid with the 24px gutter', () => {
    const grid = rule('.amber-grid')
    expect(grid).toContain('grid-template-columns: repeat(12, minmax(0, 1fr));')
    expect(grid).toContain('gap: var(--amber-space-6);')
  })

  it('has tablet and phone column spans, phone after tablet so it wins', () => {
    const tablet = mediaBlock('max-width: 1023.98px', '.amber-col-span-tablet-')
    const phone = mediaBlock('max-width: 767.98px', '.amber-col-span-phone-')
    for (let n = 1; n <= 12; n++) {
      expect(tablet).toContain(
        `.amber-col-span-tablet-${n} {\n    grid-column: span ${n} / span ${n};`,
      )
      expect(phone).toContain(
        `.amber-col-span-phone-${n} {\n    grid-column: span ${n} / span ${n};`,
      )
    }
    expect(css.indexOf('.amber-col-span-phone-1 ')).toBeGreaterThan(
      css.indexOf('.amber-col-span-tablet-12 '),
    )
  })

  it('sets the page header title in heading type, subheading on phones', () => {
    const title = rule('.amber-page-header__title')
    expect(title).toContain('font-size: var(--amber-type-heading-size);')
    expect(title).toContain('text-overflow: ellipsis;')
    expect(title).toContain('flex: 1 1 160px;')
    const phone = mediaBlock('max-width: 767.98px', '.amber-page-header__title')
    expect(phone).toContain('font-size: var(--amber-type-subheading-size);')
  })

  it('stretches the interactive card link over the card and shows focus on the card', () => {
    expect(rule('.amber-card--interactive')).toContain('position: relative;')
    expect(rule('.amber-card--interactive')).toContain('padding: var(--amber-space-6);')
    expect(rule('.amber-card--interactive')).toContain('gap: var(--amber-space-2);')
    expect(rule('.amber-card__link::after')).toContain('inset: 0;')
    expect(css).toContain('.amber-card--interactive:has(.amber-card__link:focus-visible)')
    expect(rule('.amber-card--interactive:hover')).toContain('background: var(--amber-raised);')
  })

  it('pads the input end for a suffix and a trailing control', () => {
    expect(rule('.amber-text-field__end')).toContain('position: absolute;')
    expect(rule('.amber-text-field__end--trailing')).toContain('right: 6px;')
    expect(rule('.amber-text-field__suffix')).toContain('color: var(--amber-text-muted);')
  })

  it('shows a select placeholder in text-muted', () => {
    expect(rule('.amber-select--placeholder .amber-select__control')).toContain(
      'color: var(--amber-text-muted);',
    )
  })

  it('has a wide dialog and keeps the title and actions in view while the body scrolls', () => {
    expect(rule('.amber-dialog--lg')).toContain('width: min(960px, calc(100% - 32px));')
    expect(rule('.amber-dialog__panel')).toContain('max-height: calc(100dvh - 32px);')
    expect(rule('.amber-dialog__body')).toContain('overflow-y: auto;')
    expect(rule('.amber-dialog__actions-start')).toContain('margin-right: auto;')
    expect(mediaBlock('max-width: 767.98px', '.amber-dialog__actions-start')).toContain(
      'flex-basis: 100%;',
    )
  })
})
