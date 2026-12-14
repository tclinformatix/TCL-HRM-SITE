/**
 * Signs in once and saves the session (the HttpOnly refresh cookie and the
 * app's localStorage) to `.auth/user.json` for the other projects. The specs'
 * `test` (helpers/session.js) keeps that file on the live refresh token.
 *
 *   E2E_USERNAME=... E2E_PASSWORD=... npx playwright test
 *
 * Credentials come from the environment only; never commit them.
 */
import { test as setup } from '@playwright/test'
import { STORAGE, signIn } from './helpers/session'

setup('authenticate', async ({ page }) => {
  await signIn(page)
  await page.context().storageState({ path: STORAGE })
})
