import { describe, expect, it } from 'vitest'
import { pictureIds } from '../../shared/types'
import { insertBlocks, pictureMarkdown, uploadPlaceholder, withoutPlaceholders } from '../pictures'

describe('pictureMarkdown', () => {
  it('uses the file name without its extension as the alt text', () => {
    expect(pictureMarkdown('chart.png', '/f/1')).toBe('![chart](/f/1)')
    expect(pictureMarkdown('week [3].v2.jpg', '/f/1')).toBe('![week \\[3\\].v2](/f/1)')
    expect(pictureMarkdown('.png', '/f/1')).toBe('![Picture](/f/1)')
  })
})

describe('upload placeholders', () => {
  it('are one of a kind, and saving leaves them out', () => {
    const first = uploadPlaceholder('a.png')
    const second = uploadPlaceholder('a.png')
    expect(first).not.toBe(second)
    expect(first).toMatch(/^!\[Uploading a\.png…\]\(#upload-\d+\)$/)
    expect(withoutPlaceholders(`Intro\n${first}\n${second}\nEnd`)).toBe('Intro\nEnd')
    expect(withoutPlaceholders('![a picture](/f/1)')).toBe('![a picture](/f/1)')
  })
})

describe('insertBlocks', () => {
  it('puts each block on a line of its own, in place of the selection', () => {
    expect(insertBlocks('ab', 1, 1, ['X'])).toEqual({ text: 'a\nX\nb', cursor: 4 })
    expect(insertBlocks('a\nb', 2, 2, ['X', 'Y'])).toEqual({ text: 'a\nX\nY\nb', cursor: 6 })
    expect(insertBlocks('', 0, 0, ['X'])).toEqual({ text: 'X\n', cursor: 2 })
    expect(insertBlocks('a OLD b', 2, 5, ['X'])).toEqual({ text: 'a \nX\n b', cursor: 5 })
  })
})

describe('pictureIds', () => {
  it('finds the stored pictures a page shows, once each', () => {
    const id = 'a'.repeat(24)
    const other = 'b'.repeat(24)
    const body = `![x](/resources/notes/files/${id}) and ![y](/resources/notes/files/${other})
![x again](/resources/notes/files/${id}) ![elsewhere](/resources/treasury/files/${'c'.repeat(24)})`
    expect(pictureIds('notes', body)).toEqual([id, other])
    expect(pictureIds('notes', 'no pictures')).toEqual([])
  })
})
