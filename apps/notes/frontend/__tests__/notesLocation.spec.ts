import { describe, expect, it, vi } from 'vitest'
import { memoryLocation } from '../notesLocation'

describe('memoryLocation', () => {
  it('starts at the given path, or the start page', () => {
    expect(memoryLocation().path).toBe('/')
    expect(memoryLocation('/n/1').path).toBe('/n/1')
  })

  it('moves and tells every listener, until it stops listening', () => {
    const location = memoryLocation()
    const listener = vi.fn()
    const stop = location.onPathChange(listener)

    location.navigate('/n/1')
    expect(location.path).toBe('/n/1')
    expect(listener).toHaveBeenCalledWith('/n/1')

    stop()
    location.navigate('/')
    expect(location.path).toBe('/')
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('doesn’t report a move to where it already is', () => {
    const location = memoryLocation('/n/1')
    const listener = vi.fn()
    location.onPathChange(listener)
    location.navigate('/n/1')
    expect(listener).not.toHaveBeenCalled()
  })
})
