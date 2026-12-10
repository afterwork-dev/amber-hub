import { describe, it, expect } from 'vitest'
import { entryErrors, isValidEntry } from '../entryRules'
import { firstError } from '../fieldRules'

const valid = { name: 'Gold 5g', category: 'commodities' as const, amount: '500', quantity: '3' }

describe('entryErrors', () => {
  it('finds nothing wrong with a complete entry', () => {
    expect(entryErrors(valid)).toEqual({})
    expect(isValidEntry(valid)).toBe(true)
  })

  it('names each missing field', () => {
    expect(entryErrors({ name: ' ', category: null, amount: '', quantity: '' })).toEqual({
      name: 'A name is required.',
      category: 'A category is required.',
      amount: 'An amount is required.',
      quantity: 'A quantity is required.',
    })
  })

  it('explains an unreadable amount or quantity', () => {
    const errors = entryErrors({ ...valid, amount: '12,3,4', quantity: '0' })

    expect(errors.amount).toBe('Enter an amount in euros, for example -1.234,56.')
    expect(errors.quantity).toBe('Enter a quantity above zero with up to four decimals.')
    expect(isValidEntry({ ...valid, amount: '12,3,4' })).toBe(false)
  })

  it('refuses an amount too large to store', () => {
    expect(entryErrors({ ...valid, amount: '999.999.999.999.999' }).amount).toBe(
      'Enter a smaller amount.',
    )
  })
})

describe('firstError', () => {
  it('gives the first broken rule’s message, or nothing', () => {
    const rules = [(value: unknown) => Boolean(value) || 'first', () => 'second']

    expect(firstError(rules, '')).toBe('first')
    expect(firstError(rules, 'x')).toBe('second')
    expect(firstError([() => true], 'x')).toBeUndefined()
  })
})
