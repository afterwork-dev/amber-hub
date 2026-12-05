#!/usr/bin/env node
/**
 * Signs in to a running dev Hub and saves a full-page screenshot of each given route.
 *
 *   npm run screenshot --workspace frontend -- [options] <route> [<route> ...]
 *
 * Options:
 *   --out <dir>        Output directory (default: screenshots, relative to frontend/)
 *   --prefix <name>    File name prefix, e.g. "before" or "after" (default: none)
 *   --base-url <url>   Frontend origin (default: $SCREENSHOT_BASE_URL or http://localhost:5173)
 *   --width <px>       Viewport width (default: 1440)
 *   --height <px>      Viewport height (default: 900)
 *   --no-login         Don't sign in first (for /login, /register)
 *
 * Credentials come from DEV_USERNAME / DEV_PASSWORD and default to the ones written by
 * `npm run seed:dev --workspace backend`.
 *
 * Example: npm run screenshot --workspace frontend -- --prefix after / /settings
 * writes screenshots/after-dashboard.png and screenshots/after-settings.png.
 */
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import process from 'node:process'
import { parseArgs } from 'node:util'
import { chromium } from '@playwright/test'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: 'string', default: 'screenshots' },
    prefix: { type: 'string', default: '' },
    'base-url': {
      type: 'string',
      default: process.env.SCREENSHOT_BASE_URL || 'http://localhost:5173',
    },
    width: { type: 'string', default: '1440' },
    height: { type: 'string', default: '900' },
    'no-login': { type: 'boolean', default: false },
  },
})

const routes = positionals.length > 0 ? positionals : ['/']
const baseUrl = values['base-url'].replace(/\/$/, '')
const outDir = resolve(values.out)
const username = process.env.DEV_USERNAME || 'dev_user'
const password = process.env.DEV_PASSWORD || 'dev-password'

function fileNameFor(route) {
  const slug =
    route
      .replace(/^\/+|\/+$/g, '')
      .replace(/[^A-Za-z0-9]+/g, '-')
      .toLowerCase() || 'dashboard'
  return `${values.prefix ? `${values.prefix}-` : ''}${slug}.png`
}

async function login(page) {
  await page.goto(`${baseUrl}/login`)
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Login' }).click()
  try {
    await page.waitForURL((url) => url.pathname !== '/login', { timeout: 10000 })
  } catch {
    const message = await page
      .getByTestId('form-error')
      .textContent()
      .catch(() => null)
    throw new Error(
      `Login as "${username}" failed${message ? `: ${message.trim()}` : ''}. ` +
        'Is the backend running, and has `npm run seed:dev --workspace backend` been run?',
    )
  }
}

async function main() {
  await mkdir(outDir, { recursive: true })

  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
  })
  try {
    const context = await browser.newContext({
      viewport: { width: Number(values.width), height: Number(values.height) },
      deviceScaleFactor: 2,
    })
    const page = await context.newPage()

    try {
      await page.goto(baseUrl, { timeout: 10000 })
    } catch {
      throw new Error(
        `Nothing answers at ${baseUrl}. Start the frontend with \`npm run dev:frontend\`.`,
      )
    }

    if (!values['no-login']) {
      await login(page)
    }

    for (const route of routes) {
      await page.goto(`${baseUrl}${route.startsWith('/') ? route : `/${route}`}`)
      await page.waitForLoadState('networkidle')
      const file = resolve(outDir, fileNameFor(route))
      await page.screenshot({ path: file, fullPage: true })
      console.log(file)
    }
  } finally {
    await browser.close()
  }
}

main().catch((error) => {
  console.error(error.message ?? error)
  process.exit(1)
})
