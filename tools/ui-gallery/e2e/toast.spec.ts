import { test, expect } from '@playwright/test'

test('a live toast appears in the region and closes with Escape from its close button', async ({
  page,
}) => {
  await page.goto('/components/toast')
  const region = page.getByRole('region', { name: 'Notifications' })
  await page.getByRole('button', { name: 'Show error', exact: true }).click()
  const toast = region.getByRole('alert')
  await expect(toast).toContainText('Couldn’t save the entry')
  await toast.getByRole('button', { name: 'Close' }).focus()
  await page.keyboard.press('Escape')
  await expect(toast).toBeHidden()
})

test('at most three toasts show, newest at the bottom', async ({ page }) => {
  await page.goto('/components/toast')
  const region = page.getByRole('region', { name: 'Notifications' })
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Show warning' }).click()
  const toasts = region.locator('.amber-toast:not(.amber-toast-leave-active)')
  await expect(toasts).toHaveCount(3)
  await expect(toasts.last()).toContainText('(4)')
  await expect(toasts.first()).toContainText('(2)')
})
