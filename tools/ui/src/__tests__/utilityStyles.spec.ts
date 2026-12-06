import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8')

function rule(selector: string) {
  const start = css.indexOf(`${selector} {`)
  expect(start, selector).toBeGreaterThan(-1)
  return css.slice(start, css.indexOf('}', start))
}

describe('styles.css utilities', () => {
  it('maps every spacing step to its --amber-space token, and 0 to 0', () => {
    for (const step of ['1', '2', '4', '6', '8', '12']) {
      expect(rule(`.amber-gap-${step}`)).toContain(`gap: var(--amber-space-${step});`)
      expect(rule(`.amber-mb-${step}`)).toContain(`margin-bottom: var(--amber-space-${step});`)
      expect(rule(`.amber-pt-${step}`)).toContain(`padding-top: var(--amber-space-${step});`)
    }
    expect(rule('.amber-px-0')).toContain('padding-left: 0;')
    expect(rule('.amber-px-0')).toContain('padding-right: 0;')
  })

  it('has no spacing steps outside the 4px scale', () => {
    expect(css).not.toMatch(/\.amber-[mp][tbxy]?-(3|5|7|9|10|11)\b/)
    expect(css).not.toMatch(/\.amber-gap-(0|3|5|7)\b/)
  })

  it('sets the text styles from the type tokens', () => {
    const subheading = rule('.amber-type-subheading')
    expect(subheading).toContain('font-size: var(--amber-type-subheading-size);')
    expect(subheading).toContain('font-weight: var(--amber-type-subheading-weight);')
    expect(subheading).toContain('line-height: var(--amber-type-subheading-line-height);')
    expect(rule('.amber-type-overline')).toContain('text-transform: uppercase;')
    expect(rule('.amber-text-secondary')).toContain('color: var(--amber-text-secondary);')
    expect(rule('.amber-text-error')).toContain('color: var(--amber-error);')
  })

  it('has the flex and screen-reader helpers', () => {
    expect(rule('.amber-flex')).toContain('display: flex;')
    expect(rule('.amber-items-center')).toContain('align-items: center;')
    expect(rule('.amber-justify-between')).toContain('justify-content: space-between;')
    expect(rule('.amber-sr-only')).toContain('clip: rect(0, 0, 0, 0);')
  })

  it('has a column span for every one of the 12 grid columns', () => {
    for (let n = 1; n <= 12; n++) {
      expect(rule(`.amber-col-span-${n}`)).toContain(`grid-column: span ${n} / span ${n};`)
    }
  })

  it('comes after the component rules, so a utility wins over a component default', () => {
    expect(css.indexOf('.amber-sr-only {')).toBeGreaterThan(css.indexOf('.amber-segmented {'))
  })
})
