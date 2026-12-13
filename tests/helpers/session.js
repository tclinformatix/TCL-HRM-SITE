/**
 * The `test` every signed-in spec imports, in place of `@playwright/test`'s.
 *
 * HRM rotates the refresh token on every refresh and accepts a rotated-out
 * token only briefly (see `rotation_successor` in HRM
 * `authentication/session_security.py`). Each page load refreshes, so the
 * cookie that `auth.setup.js` saved is spent after a few tests and every test
 * after that lands on the sign-in page. This `test` writes the context's
 * current cookies back to `.auth/user.json` when a test ends, so the next test
 * starts from the live token. That needs one worker, which the config sets.
 *
 * A test that signs the user out revokes the whole login, so it must not use
 * the shared session: give it `test.use({ storageState: EMPTY })` and call
 * `signIn(page)` first.
 */
import fs from 'node:fs'
import path from 'node:path'
import { expect, test as base } from '@playwright/test'

export const STORAGE = '.auth/user.json'
export const EMPTY = { cookies: [], origins: [] }

const usesSharedSession = (storageState) =>
  typeof storageState === 'string' && path.resolve(storageState) === path.resolve(STORAGE)

export const test = base.extend({
  context: async ({ context, storageState }, use) => {
    await use(context)
    if (!usesSharedSession(storageState)) return
    const state = await context.storageState().catch(() => null)
    if (state?.cookies.some((c) => c.name === 'hrm_refresh')) {
      fs.writeFileSync(STORAGE, JSON.stringify(state, null, 2))
    }
  },
})

/**
 * A page on the shared session for `beforeAll`/`afterAll`, where the `page`
 * fixture does not exist and `browser.newPage()` would start signed out.
 */
export async function withSharedSession(browser, fn) {
  const context = await browser.newContext({ storageState: STORAGE })
  try {
    return await fn(await context.newPage())
  } finally {
    const state = await context.storageState().catch(() => null)
    if (state?.cookies.some((c) => c.name === 'hrm_refresh')) {
      fs.writeFileSync(STORAGE, JSON.stringify(state, null, 2))
    }
    await context.close()
  }
}

/** Sign in through the form, in this test's own context. */
export async function signIn(page) {
  const username = process.env.E2E_USERNAME
  const password = process.env.E2E_PASSWORD
  test.skip(!username || !password, 'Set E2E_USERNAME and E2E_PASSWORD to run the signed-in specs.')
  await page.goto('/auth/sign-in')
  await page.getByPlaceholder(/employee id|email/i).fill(username)
  await page.getByPlaceholder(/password/i).fill(password)
  await page.getByRole('button', { name: /sign in|log in/i }).click()
  await page.waitForURL((url) => !url.pathname.startsWith('/auth/'), { timeout: 30000 })
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem('sec_access_token')), { timeout: 15000 })
    .toBeTruthy()
}

export { expect }
