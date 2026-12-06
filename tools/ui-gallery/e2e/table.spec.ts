import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/components/table')
})

test('clicking a sortable header switches between ascending and descending', async ({ page }) => {
  const table = page.getByRole('table', { name: 'Net worth by month' })
  const header = table.getByRole('columnheader', { name: 'Net worth' })
  await header.getByRole('button').click()
  await expect(header).toHaveAttribute('aria-sort', 'ascending')
  await expect(table.getByRole('row').nth(1)).toContainText('August 2026')
  await header.getByRole('button').click()
  await expect(header).toHaveAttribute('aria-sort', 'descending')
  await expect(table.getByRole('row').nth(1)).toContainText('November 2026')
  await expect(table.getByRole('columnheader', { name: 'Month' })).not.toHaveAttribute('aria-sort')
})

test('clicking anywhere on a row opens it', async ({ page }) => {
  const row = page.getByRole('table', { name: 'Net worth by month' }).getByRole('row', {
    name: /October 2026/,
  })
  // A point over the Assets cell: the stretched row link takes the click.
  await row.click({ position: { x: 400, y: 26 } })
  await expect(page.getByText('Last opened: October 2026')).toBeVisible()
})

test('the header stays pinned when a fixed-height table scrolls', async ({ page }) => {
  const table = page.getByRole('table', { name: 'Two years of net worth' })
  const header = table.getByRole('columnheader', { name: 'Month' })
  const container = page.locator('.amber-table', { has: table })
  const offset = async () =>
    ((await header.boundingBox())?.y ?? NaN) - ((await container.boundingBox())?.y ?? NaN)
  await container.scrollIntoViewIfNeeded()
  const before = await offset()
  await container.evaluate((element) => element.scrollTo(0, element.scrollHeight))
  await expect(table.getByRole('row').last()).toBeInViewport()
  expect(await container.evaluate((element) => element.scrollTop)).toBeGreaterThan(0)
  expect(await offset()).toBe(before)
})

test('marked columns hide on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 900 })
  const table = page.getByRole('table', { name: 'Treasury entries' })
  await expect(table.getByRole('columnheader', { name: 'Value' })).toBeVisible()
  await expect(table.getByRole('columnheader', { name: 'Location' })).toBeHidden()
  await expect(table.getByRole('columnheader', { name: 'Serial no' })).toBeHidden()
})
