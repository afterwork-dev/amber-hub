import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8')

function rule(selector: string) {
  const start = css.indexOf(`${selector} {`)
  expect(start, selector).toBeGreaterThan(-1)
  return css.slice(start, css.indexOf('}', start))
}

describe('styles.css tree', () => {
  it('has 36px rows indented 16px a level, 44px on phones', () => {
    const row = rule('.amber-tree__row')
    expect(row).toContain('min-height: 36px;')
    expect(row).toContain('calc(var(--amber-tree-level, 0) * var(--amber-space-4)')
    expect(row).toContain('border-radius: var(--amber-radius-sm);')
    expect(row).toContain('color: var(--amber-text-secondary);')
    const phone = css.slice(css.indexOf('Phones get the drawer'))
    expect(phone).toMatch(
      /@media \(max-width: 767\.98px\) \{\s+\.amber-tree__row \{\s+min-height: 44px;/,
    )
  })

  it('fills a hovered row raised and the active row accent-tint with accent-400 text', () => {
    expect(rule('.amber-tree__row:is(:hover, .amber-is-hover)')).toContain(
      'background: var(--amber-raised);',
    )
    const active = rule(
      '.amber-tree__row--active,\n.amber-tree__row--active:is(:hover, .amber-is-hover)',
    )
    expect(active).toContain('background: var(--amber-accent-tint);')
    expect(active).toContain('color: var(--amber-accent-400);')
    expect(rule('.amber-tree__row--active .amber-tree__title')).toContain('font-weight: 600;')
  })

  it('turns the chevron down when open and cuts long titles with an ellipsis', () => {
    expect(rule('.amber-tree__toggle--expanded svg')).toContain('transform: rotate(90deg);')
    expect(rule('.amber-tree--flat .amber-tree__spacer')).toContain('display: none;')
    const lines = rule('.amber-tree__title,\n.amber-tree__description')
    expect(lines).toContain('text-overflow: ellipsis;')
    expect(lines).toContain('white-space: nowrap;')
    expect(rule('.amber-tree__label')).toContain('min-width: 0;')
    // Its own rule, not the shared ellipsis rule above that also names it.
    const description = css.indexOf('}\n\n.amber-tree__description {')
    expect(css.slice(description + 1, css.indexOf('}', description + 1))).toContain(
      'color: var(--amber-text-muted);',
    )
  })

  it('uses the standard focus ring on both buttons', () => {
    const focus = rule(
      '.amber-tree__toggle:is(:focus-visible, .amber-is-focus),\n.amber-tree__label:is(:focus-visible, .amber-is-focus)',
    )
    expect(focus).toContain('box-shadow: var(--amber-focus-ring);')
  })
})
