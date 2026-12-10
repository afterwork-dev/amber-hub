import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8')

function rule(selector: string): string {
  const start = css.indexOf(`${selector} {`)
  expect(start, `${selector} rule`).toBeGreaterThanOrEqual(0)
  return css.slice(start, css.indexOf('}', start))
}

describe('styles.css table', () => {
  it('has a card-filled, rounded, clipped and scrolling container', () => {
    const container = rule('.amber-table')
    expect(container).toContain('background: var(--amber-card)')
    expect(container).toContain('border-radius: var(--amber-radius-lg)')
    expect(container).toContain('box-shadow: var(--amber-elevation-1)')
    expect(container).toContain('overflow: auto')
  })

  it('has a 44px pinned overline header with a raised hairline', () => {
    const header = rule('.amber-table__header')
    for (const declaration of [
      'position: sticky',
      'top: 0',
      'height: 44px',
      'border-bottom: 1px solid var(--amber-raised)',
      'color: var(--amber-text-muted)',
      'font-size: var(--amber-type-overline-size)',
      'letter-spacing: 0.12em',
      'text-transform: uppercase',
    ]) {
      expect(header).toContain(declaration)
    }
  })

  it('has 52px body rows with 16px padding, 24px at the edges', () => {
    expect(rule('.amber-table__cell')).toContain('height: 52px')
    expect(rule('.amber-table__cell')).toContain('padding: 0 var(--amber-space-4)')
    expect(css).toContain(
      '.amber-table__cell:first-child {\n  padding-inline-start: var(--amber-space-6);',
    )
    expect(css).toContain(
      '.amber-table__cell:last-child {\n  padding-inline-end: var(--amber-space-6);',
    )
    expect(rule('.amber-table__cell--main')).toContain('color: var(--amber-text-primary)')
  })

  it('separates rows with a hairline but not after the last', () => {
    expect(rule('.amber-table__row + .amber-table__row > .amber-table__cell')).toContain(
      'border-top: 1px solid var(--amber-raised)',
    )
    expect(rule('.amber-table__cell')).not.toContain('border-bottom')
  })

  it('fills interactive rows on hover with base and selected rows with accent-tint', () => {
    expect(
      rule('.amber-table--interactive .amber-table__row:is(:hover, .amber-is-hover)'),
    ).toContain('background: var(--amber-base)')
    expect(css).toMatch(
      /\.amber-table__row--selected,[^{]*\{\s*background: var\(--amber-accent-tint\)/,
    )
  })

  it('right-aligns numbers with tabular figures', () => {
    const numeric = rule('.amber-table__cell--numeric')
    expect(numeric).toContain('text-align: end')
    expect(numeric).toContain('font-variant-numeric: tabular-nums')
  })

  it('colours the sort chevron muted, and accent-500 when sorted', () => {
    expect(rule('.amber-table__sort-icon')).toContain('color: var(--amber-text-muted)')
    expect(rule('.amber-table__sort--active .amber-table__sort-icon')).toContain(
      'color: var(--amber-accent-500)',
    )
    expect(rule('.amber-table__sort:focus-visible')).toContain('var(--amber-focus-ring)')
  })

  it('has a text-primary 600 footer with a hairline above', () => {
    const footer = rule('.amber-table__footer > .amber-table__cell')
    expect(footer).toContain('border-top: 1px solid var(--amber-raised)')
    expect(footer).toContain('color: var(--amber-text-primary)')
    expect(footer).toContain('font-weight: 600')
  })

  it('stretches a row link over the row', () => {
    expect(rule('.amber-table__row')).toContain('position: relative')
    expect(rule('.amber-table__row-link::after')).toContain('inset: 0')
  })

  it('makes a row link read as the cell text, with a focus ring', () => {
    const link = rule('.amber-table__row-link')
    for (const declaration of ['padding: 0', 'border: none', 'background: none', 'font: inherit']) {
      expect(link).toContain(declaration)
    }
    const focus = rule('.amber-table__row-link:focus-visible')
    expect(focus).toContain('outline: 1px solid var(--amber-accent-500)')
    expect(focus).toContain('box-shadow: var(--amber-focus-ring)')
  })

  it('keeps body states in view when the columns scroll', () => {
    expect(rule('.amber-table')).toContain('container-type: inline-size')
    const content = rule('.amber-table__state-content')
    expect(content).toContain('position: sticky')
    expect(content).toContain('width: 100cqi')
  })

  it('hides marked columns below tablet and phone widths', () => {
    expect(css).toMatch(
      /@media \(max-width: 1023\.98px\) \{\s*\.amber-table__cell--hide-tablet \{\s*display: none;/,
    )
    expect(css).toMatch(
      /@media \(max-width: 767\.98px\) \{\s*\.amber-table__cell--hide-phone \{\s*display: none;/,
    )
  })

  it('lets a wrapping column wrap, down to 160px, with room around its lines', () => {
    const wrap = rule('.amber-table__cell.amber-table__cell--wrap')
    expect(wrap).toContain('white-space: normal')
    expect(wrap).toContain('overflow-wrap: break-word')
    expect(wrap).toContain('min-width: 160px')
    expect(wrap).toContain('padding-block: calc(var(--amber-space-1) + var(--amber-space-2))')
  })

  it('keeps the table rules before the reduced-motion block', () => {
    const marker = '@media (prefers-reduced-motion: reduce)'
    expect(css.lastIndexOf('.amber-table__')).toBeLessThan(css.lastIndexOf(marker))
  })
})
