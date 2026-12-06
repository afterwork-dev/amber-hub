import { describe, expect, it } from 'vitest'
import { placeMenu } from '../components/menu'

const viewport = { width: 1000, height: 800 }
const panel = { width: 240, height: 200 }
const at = (left: number, top: number, width = 100, height = 40) => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
})

describe('placeMenu', () => {
  it('opens 8px below the trigger, aligned to its start', () => {
    expect(placeMenu({ trigger: at(100, 100), panel, viewport })).toEqual({
      top: 148,
      left: 100,
      placement: 'bottom',
    })
  })

  it('flips above when there is no room below', () => {
    expect(placeMenu({ trigger: at(100, 700), panel, viewport })).toEqual({
      top: 492,
      left: 100,
      placement: 'top',
    })
  })

  it('stays below when there is even less room above', () => {
    const result = placeMenu({
      trigger: at(100, 300),
      panel: { width: 240, height: 600 },
      viewport,
    })
    expect(result.placement).toBe('bottom')
    expect(result.top).toBe(192)
  })

  it('aligns to the trigger end when the start would overflow', () => {
    expect(placeMenu({ trigger: at(880, 100), panel, viewport }).left).toBe(740)
  })

  it('aligns to the right edge for start in right-to-left', () => {
    expect(placeMenu({ trigger: at(500, 100), panel, viewport, rtl: true }).left).toBe(360)
    expect(placeMenu({ trigger: at(20, 100), panel, viewport, rtl: true }).left).toBe(20)
  })

  it('stays 8px inside the viewport when neither alignment fits', () => {
    expect(placeMenu({ trigger: at(2, 100, 4), panel, viewport }).left).toBe(8)
  })
})
