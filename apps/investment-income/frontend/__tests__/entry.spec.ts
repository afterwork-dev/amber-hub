import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import type { AppContext } from '@amber-hub/app-sdk/frontend'
import { mount, unmount } from '../entry'

// The app at its start page. How it follows its address is InvestmentIncomeApp.spec.ts's part.
const context: AppContext = {
  appId: 'investment-income',
  path: '/',
  navigate: () => undefined,
  onPathChange: () => () => undefined,
}

let container: HTMLDivElement
let root: ShadowRoot

function headStyleCount(): number {
  return document.head.querySelectorAll('style').length
}

beforeEach(() => {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = container.attachShadow({ mode: 'open' })
})

afterEach(() => {
  container.remove()
})

describe('Investment Income frontend entry', () => {
  it('renders the shell into the ShadowRoot it is given', () => {
    mount(root, context)

    const headings = root.querySelectorAll('h1')
    expect(headings).toHaveLength(1)
    expect(headings[0]?.textContent?.trim()).toBe('Investment Income')
    expect(root.querySelectorAll('.amber-page-header')).toHaveLength(1)
  })

  it('hands the app the context the Hub gives it, so it can follow its address', () => {
    const onPathChange = vi.fn(() => () => undefined)

    mount(root, { ...context, onPathChange })

    expect(onPathChange).toHaveBeenCalledTimes(1)
  })

  it('injects exactly one stylesheet, inside the shadow root', () => {
    mount(root, context)

    const styles = root.querySelectorAll('style')
    expect(styles).toHaveLength(1)
    expect(styles[0]?.textContent).not.toBe('')
  })

  it('never writes a stylesheet into the document head (isolation guarantee)', () => {
    const before = headStyleCount()

    mount(root, context)
    expect(headStyleCount()).toBe(before)

    unmount(root)
    expect(headStyleCount()).toBe(before)
  })

  it('leaves the shadow root empty after unmount', () => {
    mount(root, context)
    unmount(root)

    expect(root.childNodes).toHaveLength(0)
  })

  it('does not duplicate anything across repeated visits', () => {
    for (let visit = 0; visit < 10; visit += 1) {
      mount(root, context)
      unmount(root)
    }
    mount(root, context)

    expect(root.querySelectorAll('style')).toHaveLength(1)
    expect(root.querySelectorAll('h1')).toHaveLength(1)
    expect(root.querySelectorAll('.amber-toast-region')).toHaveLength(1)
  })

  // AmberUI's styles are global CSS, which the Hub's document copy can't reach in here.
  it("brings AmberUI's component styles into the shadow root", () => {
    mount(root, context)

    expect(root.querySelector('style')?.textContent).toContain('.amber-button')
  })

  // Lucide icons are inline SVG, so they render inside a shadow root as they do anywhere else.
  it('renders its icons as inline SVG', () => {
    mount(root, context)

    const newButton = [...root.querySelectorAll('button')].find(
      (button) => button.textContent?.trim() === 'New',
    )
    expect(newButton?.querySelector('svg')).not.toBeNull()
  })

  // Feature 014 asserted no network call at all; feature 017 gives the app a list that loads on
  // mount. What still has to hold is that an unreachable backend costs the user the entries, not
  // the app: the shell renders in full either way.
  it('renders the shell in full even when the backend is unreachable', async () => {
    const fetchSpy = globalThis.fetch
    globalThis.fetch = (() => Promise.reject(new Error('backend down'))) as typeof fetch

    mount(root, context)
    await new Promise((resolve) => setTimeout(resolve, 0))

    const headings = root.querySelectorAll('h1')
    expect(headings).toHaveLength(1)
    expect(headings[0]?.textContent?.trim()).toBe('Investment Income')
    expect(root.textContent).toMatch(/could not be loaded/i)

    globalThis.fetch = fetchSpy
  })
})
