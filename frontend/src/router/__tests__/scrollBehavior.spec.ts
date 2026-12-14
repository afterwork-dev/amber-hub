import { describe, expect, it } from 'vitest'
import type { RouteLocationNormalized } from 'vue-router'
import { scrollBehavior } from '../scrollBehavior'

const at = (path: string) => ({ path }) as RouteLocationNormalized

describe('scrollBehavior', () => {
  it('returns to the saved position on back and forward', () => {
    expect(scrollBehavior(at('/apps/notes'), at('/apps/notes/n/1'), { left: 0, top: 640 })).toEqual(
      {
        left: 0,
        top: 640,
      },
    )
  })

  it("starts a new page, including an app's new path, at the top", () => {
    expect(scrollBehavior(at('/apps/notes/n/2'), at('/apps/notes/n/1'), null)).toEqual({ top: 0 })
    expect(scrollBehavior(at('/settings'), at('/'), null)).toEqual({ top: 0 })
  })

  it('leaves the scroll alone when only the query or hash changes', () => {
    expect(scrollBehavior(at('/apps/notes'), at('/apps/notes'), null)).toBe(false)
  })
})
