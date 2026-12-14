/**
 * Session helpers for the Playwright specs.
 *
 * The refresh token is an HttpOnly cookie saved in `.auth/user.json` by
 * `auth.setup.js`; the app turns it into an access token (kept in this tab's
 * sessionStorage) on first load. Specs that call the APIs directly read that
 * access token here.
 */
import { expect } from '@playwright/test'

// Against a deployed site (E2E_BASE_URL) the API host must be given too; the
// localhost default only fits a local dev server.
if (process.env.E2E_BASE_URL && !process.env.NEXT_PUBLIC_BACKEND_API_URL) {
  throw new Error('E2E_BASE_URL is set: set NEXT_PUBLIC_BACKEND_API_URL to its HRM API as well.')
}
export const API = process.env.NEXT_PUBLIC_BACKEND_API_URL || 'http://127.0.0.1:8000'

export const accessToken = async (page) => {
  if (!/^https?:/.test(page.url())) await page.goto('/dashboards/analytics')
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem('sec_access_token')), { timeout: 15000 })
    .toBeTruthy()
  return page.evaluate(() => sessionStorage.getItem('sec_access_token'))
}

export const authHeaders = async (page) => ({
  Authorization: `Bearer ${await accessToken(page)}`,
  'Content-Type': 'application/json',
})
