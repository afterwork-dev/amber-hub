import { MAX_NAME_LENGTH } from '../shared/entry-limits'
import { isValidAmountCents, isValidQuantity } from '../shared/entryValue'
import { firstError, optional, requiredText, type Rule } from './fieldRules'
import type { DraftRow } from './monthDraft'
import { parseEurInput } from './parseEurInput'
import { parseQuantityInput } from './parseQuantityInput'

const required =
  (message: string): Rule =>
  (value) =>
    String(value ?? '').trim() !== '' || message

const nameRules = requiredText('name', MAX_NAME_LENGTH)

const categoryRules: Rule[] = [(value) => Boolean(value) || 'A category is required.']

const amountRules: Rule[] = [
  required('An amount is required.'),
  optional((value) => {
    const parsed = parseEurInput(String(value))
    return (
      (parsed.valid && parsed.cents !== undefined) ||
      'Enter an amount in euros, for example -1.234,56.'
    )
  }),
  optional((value) => {
    const parsed = parseEurInput(String(value))
    return !parsed.valid || isValidAmountCents(parsed.cents ?? 0) || 'Enter a smaller amount.'
  }),
]

const quantityRules: Rule[] = [
  required('A quantity is required.'),
  optional((value) => {
    const parsed = parseQuantityInput(String(value))
    return (
      (parsed !== null && isValidQuantity(parsed)) ||
      'Enter a quantity above zero with up to four decimals.'
    )
  }),
]

export type EntryFields = Pick<DraftRow, 'name' | 'category' | 'amount' | 'quantity'>

export type EntryErrors = Partial<Record<keyof EntryFields, string>>

/** Each field's first error, if any. The month form checks these when it is saved. */
export function entryErrors(row: EntryFields): EntryErrors {
  const errors: EntryErrors = {}
  const name = firstError(nameRules, row.name)
  const category = firstError(categoryRules, row.category)
  const amount = firstError(amountRules, row.amount)
  const quantity = firstError(quantityRules, row.quantity)

  if (name) errors.name = name
  if (category) errors.category = category
  if (amount) errors.amount = amount
  if (quantity) errors.quantity = quantity
  return errors
}

export function isValidEntry(row: EntryFields): boolean {
  return Object.keys(entryErrors(row)).length === 0
}
