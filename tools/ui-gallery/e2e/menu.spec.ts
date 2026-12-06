import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/components/menu')
})

test('the keyboard opens the menu, moves, activates and returns focus', async ({ page }) => {
  const trigger = page.getByRole('button', { name: 'Row actions' })
  await trigger.focus()
  await page.keyboard.press('Enter')
  const menu = page.getByRole('menu', { name: 'Row actions' })
  await expect(menu).toBeVisible()
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await expect(menu.getByRole('menuitem', { name: 'Rename' })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  // Export is disabled, so it's skipped.
  await expect(menu.getByRole('menuitem', { name: 'Archive' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(menu).toBeHidden()
  await expect(trigger).toBeFocused()
  await expect(page.getByText('Last action: Archive')).toBeVisible()
})

test('Escape closes the menu and returns focus to the trigger', async ({ page }) => {
  const trigger = page.getByRole('button', { name: 'Row actions' })
  await trigger.click()
  const menu = page.getByRole('menu', { name: 'Row actions' })
  await expect(menu).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('a click outside closes the menu', async ({ page }) => {
  await page.getByRole('button', { name: 'Row actions' }).click()
  const menu = page.getByRole('menu', { name: 'Row actions' })
  await expect(menu).toBeVisible()
  await page.mouse.click(5, 5)
  await expect(menu).toBeHidden()
})

test('the panel opens 8px below its trigger, aligned to its start', async ({ page }) => {
  const trigger = page.getByRole('button', { name: 'Row actions' })
  await trigger.click()
  const menu = page.getByRole('menu', { name: 'Row actions' })
  await expect(menu).toBeVisible()
  const triggerBox = await trigger.boundingBox()
  const menuBox = await menu.boundingBox()
  expect(menuBox?.x).toBeCloseTo(triggerBox?.x ?? 0, 0)
  expect(menuBox?.y).toBeCloseTo((triggerBox?.y ?? 0) + (triggerBox?.height ?? 0) + 8, 0)
  expect(menuBox?.width).toBeGreaterThanOrEqual(200)
  const item = await menu.getByRole('menuitem', { name: 'Rename' }).boundingBox()
  expect(item?.height).toBeGreaterThanOrEqual(44)
})

test('near the end of the page the panel aligns to the trigger end', async ({ page }) => {
  const trigger = page.getByRole('button', { name: 'Edge actions' })
  await trigger.click()
  const menu = page.getByRole('menu', { name: 'Edge actions' })
  await expect(menu).toBeVisible()
  const triggerBox = await trigger.boundingBox()
  const menuBox = await menu.boundingBox()
  expect((menuBox?.x ?? 0) + (menuBox?.width ?? 0)).toBeCloseTo(
    (triggerBox?.x ?? 0) + (triggerBox?.width ?? 0),
    0,
  )
})

test('a long menu scrolls at half the viewport height', async ({ page }) => {
  await page.getByRole('button', { name: 'Long list' }).click()
  const menu = page.getByRole('menu', { name: 'Long list' })
  await expect(menu).toBeVisible()
  const box = await menu.boundingBox()
  const viewport = page.viewportSize()
  expect(box?.height ?? 0).toBeLessThanOrEqual((viewport?.height ?? 0) / 2 + 1)
  await page.keyboard.press('End')
  await expect(menu.getByRole('menuitem', { name: 'December' })).toBeInViewport()
})

test('checkable items toggle', async ({ page }) => {
  await page.getByRole('button', { name: 'View' }).click()
  const item = page.getByRole('menuitemcheckbox', { name: 'Show archived' })
  await expect(item).toHaveAttribute('aria-checked', 'false')
  await item.click()
  await expect(page.getByText('Show archived: true')).toBeVisible()
})
