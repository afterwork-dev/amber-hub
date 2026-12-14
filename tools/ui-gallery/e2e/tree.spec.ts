import { test, expect, type Locator } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/components/tree')
})

async function box(locator: Locator) {
  const result = await locator.boundingBox()
  if (!result) throw new Error('no bounding box')
  return result
}

test('the chevron opens and closes an entry, and the title picks it', async ({ page }) => {
  const tree = page.getByRole('list', { name: 'Notebook pages' })
  await expect(tree.getByRole('button', { name: 'Dividends and payout dates' })).toHaveAttribute(
    'aria-current',
    'page',
  )

  await tree.getByRole('button', { name: 'Expand Languages' }).click()
  await expect(tree.getByRole('button', { name: 'Collapse Languages' })).toHaveAttribute(
    'aria-expanded',
    'true',
  )
  await tree.getByRole('button', { name: 'Spanish', exact: true }).click()
  await expect(page.getByText('Picked: spanish.')).toBeVisible()
  await expect(tree.getByRole('button', { name: 'Spanish', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )

  await tree.getByRole('button', { name: 'Collapse Personal finance' }).click()
  await expect(tree.getByRole('button', { name: 'Taxes' })).toHaveCount(0)
})

test('indents each level 16px and lines titles up with or without a chevron', async ({ page }) => {
  const tree = page.getByRole('list', { name: 'Notebook pages' })
  const top = await box(tree.getByRole('button', { name: 'Personal finance', exact: true }))
  const child = await box(tree.getByRole('button', { name: 'Investing', exact: true }))
  const leaf = await box(tree.getByRole('button', { name: 'Taxes' }))
  const grandchild = await box(tree.getByRole('button', { name: 'ETFs and index funds' }))
  expect(child.x - top.x).toBe(16)
  expect(leaf.x).toBe(child.x)
  expect(grandchild.x - child.x).toBe(16)
})

test('cuts a long title with an ellipsis instead of widening the card', async ({ page }) => {
  const tree = page.getByRole('list', { name: 'Course pages' })
  const title = tree.locator('.amber-tree__title').first()
  const overflows = await title.evaluate((element) => element.scrollWidth > element.clientWidth)
  expect(overflows).toBe(true)
  expect((await box(tree)).width).toBeLessThanOrEqual(260)
})
