import { describe, expect, it } from 'vitest'
import { assetIdFromPath, assetPath } from '../assetPath'

describe('assetIdFromPath', () => {
  it('reads the overview and an asset', () => {
    expect(assetIdFromPath('/')).toBeNull()
    expect(assetIdFromPath('/assets/abc')).toBe('abc')
    expect(assetIdFromPath('/assets/abc/')).toBe('abc')
  })

  it('ignores the query and hash, and decodes the id', () => {
    expect(assetIdFromPath('/assets/a%20b?x=1#top')).toBe('a b')
    expect(assetIdFromPath('/?x=1')).toBeNull()
  })

  it('treats anything else as the overview', () => {
    expect(assetIdFromPath('/assets')).toBeNull()
    expect(assetIdFromPath('/assets/')).toBeNull()
    expect(assetIdFromPath('/assets/abc/payouts')).toBeNull()
    expect(assetIdFromPath('/elsewhere')).toBeNull()
    expect(assetIdFromPath('/assets/%E0%A4%A')).toBeNull()
  })
})

describe('assetPath', () => {
  it('builds the path assetIdFromPath reads back', () => {
    expect(assetPath('abc')).toBe('/assets/abc')
    expect(assetPath('a/b?c')).toBe('/assets/a%2Fb%3Fc')
    expect(assetIdFromPath(assetPath('a/b?c'))).toBe('a/b?c')
  })
})
