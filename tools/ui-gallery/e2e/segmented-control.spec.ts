import { test, expect, type Locator } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/components/segmented-control')
})

async function box(locator: Locator) {
  const result = await locator.boundingBox()
  if (!result) throw new Error('no bounding box')
  return result
}

test('the arrow keys select and wrap, and only the selected segment is a tab stop', async ({
  page,
}) => {
  const group = page.getByRole('radiogroup', { name: 'Period', exact: true })
  const month = group.getByRole('radio', { name: 'Month' })
  const quarter = group.getByRole('radio', { name: 'Quarter' })
  const year = group.getByRole('radio', { name: 'Year' })
  await expect(month).toHaveAttribute('aria-checked', 'true')

  await month.focus()
  await page.keyboard.press('ArrowRight')
  await expect(quarter).toBeFocused()
  await expect(quarter).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByText('Period: quarter')).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(month).toBeFocused()
  await expect(month).toHaveAttribute('aria-checked', 'true')
  await page.keyboard.press('ArrowLeft')
  await expect(year).toHaveAttribute('aria-checked', 'true')

  // Tab leaves the group for the next group's selected segment; Shift+Tab comes back to the
  // selected segment, not the last one.
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('radiogroup', { name: 'Category' }).getByRole('radio', { name: 'All' }),
  ).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(year).toBeFocused()
})

test('a click selects and the fill slides under the selected segment', async ({ page }) => {
  const group = page.getByRole('radiogroup', { name: 'Period', exact: true })
  const indicator = group.locator('.amber-segmented__indicator')
  const year = group.getByRole('radio', { name: 'Year' })
  await year.click()
  await expect(year).toHaveAttribute('aria-checked', 'true')
  await expect(group).toHaveClass(/amber-segmented--animated/)
  await expect
    .poll(async () => {
      const [fill, segment] = await Promise.all([box(indicator), box(year)])
      return Math.abs(fill.x - segment.x) + Math.abs(fill.width - segment.width)
    })
    .toBeLessThan(1)
})

test('selecting a segment does not change its width', async ({ page }) => {
  const group = page.getByRole('radiogroup', { name: 'Period', exact: true })
  const quarter = group.getByRole('radio', { name: 'Quarter' })
  const before = await box(quarter)
  await quarter.click()
  await expect(quarter).toHaveAttribute('aria-checked', 'true')
  expect((await box(quarter)).width).toBeCloseTo(before.width, 1)
})

test('arrow keys skip a disabled segment, which a click cannot select', async ({ page }) => {
  const group = page.getByRole('radiogroup', { name: 'Range' })
  const month = group.getByRole('radio', { name: 'Month' })
  const year = group.getByRole('radio', { name: 'Year' })
  await expect(year).toBeDisabled()
  await month.focus()
  await page.keyboard.press('ArrowRight')
  await expect(group.getByRole('radio', { name: 'All time' })).toBeFocused()
  await expect(group.getByRole('radio', { name: 'All time' })).toHaveAttribute(
    'aria-checked',
    'true',
  )
  await year.click({ force: true })
  await expect(year).toHaveAttribute('aria-checked', 'false')
})

test('a disabled control disables every segment', async ({ page }) => {
  const group = page.getByRole('radiogroup', { name: 'Disabled period' })
  for (const radio of await group.getByRole('radio').all()) await expect(radio).toBeDisabled()
})

test('icon-only segments are named by their aria-label', async ({ page }) => {
  const group = page.getByRole('radiogroup', { name: 'Layout', exact: true })
  await expect(group.getByRole('radio', { name: 'Grid' })).toHaveAttribute('aria-checked', 'true')
  await group.getByRole('radio', { name: 'List' }).click()
  await expect(group.getByRole('radio', { name: 'List' })).toHaveAttribute('aria-checked', 'true')
})

test('sizes follow the spec: 48/40px, sm 36/28px with a 44px hit area', async ({ page }) => {
  const group = page.getByRole('radiogroup', { name: 'Period', exact: true })
  expect((await box(group)).height).toBe(48)
  expect((await box(group.getByRole('radio', { name: 'Month' }))).height).toBe(40)

  const small = page.getByRole('radiogroup', { name: 'Small period' })
  expect((await box(small)).height).toBe(36)
  const segment = small.getByRole('radio', { name: 'Quarter' })
  // page.mouse works in viewport coordinates, so the segment has to be on screen.
  await segment.scrollIntoViewIfNeeded()
  const segmentBox = await box(segment)
  expect(segmentBox.height).toBe(28)
  // A point 7px above the segment is outside it but inside its hit area.
  await page.mouse.click(segmentBox.x + segmentBox.width / 2, segmentBox.y - 7)
  await expect(segment).toHaveAttribute('aria-checked', 'true')
})

test('a block control fills its parent and shares the width equally', async ({ page }) => {
  const group = page.getByRole('radiogroup', { name: 'Block period' })
  const parent = await box(group.locator('..'))
  expect((await box(group)).width).toBeCloseTo(parent.width, 0)
  const widths = await Promise.all(
    (await group.getByRole('radio').all()).map(async (radio) => (await box(radio)).width),
  )
  for (const width of widths) expect(width).toBeCloseTo(widths[0] ?? 0, 0)
})
