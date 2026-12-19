import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAutosave } from '../useAutosave'

function deferred() {
  let resolve!: () => void
  let reject!: (error: Error) => void
  const promise = new Promise<void>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('useAutosave', () => {
  it('saves the latest value once the changes pause', async () => {
    const save = vi.fn(async () => undefined)
    const autosave = useAutosave(save, { delay: 800 })
    expect(autosave.status.value).toBe('saved')

    autosave.change('a')
    await vi.advanceTimersByTimeAsync(500)
    autosave.change('ab')
    expect(autosave.status.value).toBe('unsaved')
    await vi.advanceTimersByTimeAsync(799)
    expect(save).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    expect(save.mock.calls).toEqual([['ab']])
    expect(autosave.status.value).toBe('saved')
  })

  it('saves one at a time, then the value that came in meanwhile', async () => {
    const first = deferred()
    const save = vi.fn().mockReturnValueOnce(first.promise).mockResolvedValue(undefined)
    const autosave = useAutosave(save, { delay: 10 })

    autosave.change('a')
    await vi.advanceTimersByTimeAsync(10)
    expect(autosave.status.value).toBe('saving')
    autosave.change('ab')
    await vi.advanceTimersByTimeAsync(10)
    expect(save).toHaveBeenCalledTimes(1)

    first.resolve()
    await vi.advanceTimersByTimeAsync(0)
    expect(save.mock.calls).toEqual([['a'], ['ab']])
    expect(autosave.status.value).toBe('saved')
  })

  it('keeps a value that failed to save and tries again', async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined)
    const autosave = useAutosave(save, { delay: 10, retryDelay: 1000 })

    autosave.change('a')
    await vi.advanceTimersByTimeAsync(10)
    expect(autosave.status.value).toBe('failed')

    await vi.advanceTimersByTimeAsync(1000)
    expect(save.mock.calls).toEqual([['a'], ['a']])
    expect(autosave.status.value).toBe('saved')
  })

  it('tries the newest value next when one came in while a save was failing', async () => {
    const first = deferred()
    const save = vi.fn().mockReturnValueOnce(first.promise).mockResolvedValue(undefined)
    const autosave = useAutosave(save, { delay: 10, retryDelay: 1000 })

    autosave.change('a')
    await vi.advanceTimersByTimeAsync(10)
    autosave.change('ab')
    first.reject(new Error('offline'))
    await vi.advanceTimersByTimeAsync(999)
    expect(save.mock.calls).toEqual([['a']])
    await vi.advanceTimersByTimeAsync(1)
    expect(save.mock.calls).toEqual([['a'], ['ab']])
    expect(autosave.status.value).toBe('saved')
  })

  it('flush saves at once and says whether everything is saved', async () => {
    const save = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('no'))
    const autosave = useAutosave(save, { delay: 10_000 })

    expect(await autosave.flush()).toBe(true)
    expect(save).not.toHaveBeenCalled()

    autosave.change('a')
    expect(await autosave.flush()).toBe(true)
    expect(save).toHaveBeenCalledWith('a')

    autosave.change('b')
    expect(await autosave.flush()).toBe(false)
    expect(autosave.status.value).toBe('failed')
  })

  it('flush waits for a save already under way', async () => {
    const first = deferred()
    const save = vi.fn().mockReturnValueOnce(first.promise)
    const autosave = useAutosave(save, { delay: 10 })
    autosave.change('a')
    await vi.advanceTimersByTimeAsync(10)

    let done: boolean | undefined
    void autosave.flush().then((result) => (done = result))
    await vi.advanceTimersByTimeAsync(0)
    expect(done).toBeUndefined()
    first.resolve()
    await vi.advanceTimersByTimeAsync(0)
    expect(done).toBe(true)
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('stop cancels a pending save', async () => {
    const save = vi.fn(async () => undefined)
    const autosave = useAutosave(save, { delay: 10 })
    autosave.change('a')
    autosave.stop()
    await vi.advanceTimersByTimeAsync(100)
    expect(save).not.toHaveBeenCalled()
    expect(autosave.status.value).toBe('unsaved')
  })
})
