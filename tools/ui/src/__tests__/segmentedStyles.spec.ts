import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8')

function rule(selector: string) {
  const start = css.indexOf(`${selector} {`)
  expect(start, selector).toBeGreaterThan(-1)
  return css.slice(start, css.indexOf('}', start))
}

describe('styles.css segmented control', () => {
  it('has a 48px card pill container with 4px padding, 36px when sm', () => {
    const container = rule('.amber-segmented')
    expect(container).toContain('height: var(--amber-space-12);')
    expect(container).toContain('padding: var(--amber-space-1);')
    expect(container).toContain('border-radius: var(--amber-radius-full);')
    expect(container).toContain('background: var(--amber-card);')
    expect(rule('.amber-segmented--sm')).toContain('height: 36px;')
    expect(rule('.amber-segmented--block .amber-segmented__segment')).toContain('flex: 1 1 0;')
  })

  it('has 40px segments with 16px padding at weight 500, 28px when sm', () => {
    const segment = rule('.amber-segmented__segment')
    expect(segment).toContain('height: 40px;')
    expect(segment).toContain('padding: 0 var(--amber-space-4);')
    expect(segment).toContain('font-weight: 500;')
    expect(segment).toContain('color: var(--amber-text-secondary);')
    expect(rule('.amber-segmented--sm .amber-segmented__segment')).toContain('height: 28px;')
  })

  it('slides an accent-tint fill over the fast duration and styles the selected text', () => {
    expect(rule('.amber-segmented__indicator')).toContain('background: var(--amber-accent-tint);')
    expect(rule('.amber-segmented--animated .amber-segmented__indicator')).toContain(
      'transform var(--amber-duration-fast) var(--amber-easing)',
    )
    const selected = rule('.amber-segmented__segment--selected')
    expect(selected).toContain('color: var(--amber-accent-400);')
    expect(selected).toContain('font-weight: 600;')
  })

  it('has hover, focus and disabled states', () => {
    expect(css).toMatch(
      /\.amber-segmented__segment:is\(:hover, \.amber-is-hover\)[^{]*\{\s*background: var\(--amber-raised\);/,
    )
    const focus = rule('.amber-segmented__segment:is(:focus-visible, .amber-is-focus)')
    expect(focus).toContain('outline: 1px solid var(--amber-accent-500);')
    expect(focus).toContain('box-shadow: var(--amber-focus-ring);')
    expect(rule('.amber-segmented__segment:disabled')).toContain('color: var(--amber-text-muted);')
  })
})
