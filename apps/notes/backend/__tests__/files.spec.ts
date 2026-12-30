import { describe, expect, it } from 'vitest'
import { canAccessFile } from '../files'

const ALICE = { id: 'u1', username: 'alice' }
const BOB = { id: 'u2', username: 'bob' }
const picture = {
  id: 'f1',
  name: 'chart.png',
  contentType: 'image/png',
  size: 4,
  createdAt: '2026-12-14T10:00:00.000Z',
  uploadedBy: 'u1',
}

describe('canAccessFile', () => {
  it('lets anyone add a picture', () => {
    const file = { name: 'chart.png', contentType: 'image/png', size: 4 }
    expect(canAccessFile({ action: 'store', user: BOB, file })).toBe(true)
  })

  it('shows and deletes a picture only for whoever added it', () => {
    expect(canAccessFile({ action: 'read', user: ALICE, file: picture })).toBe(true)
    expect(canAccessFile({ action: 'delete', user: ALICE, file: picture })).toBe(true)
    expect(canAccessFile({ action: 'read', user: BOB, file: picture })).toBe(false)
    expect(canAccessFile({ action: 'delete', user: BOB, file: picture })).toBe(false)
  })
})
