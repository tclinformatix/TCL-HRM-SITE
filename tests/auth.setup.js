/**
 * Signs in once and saves the session (the HttpOnly refresh cookie and the
 * app's localStorage) to `.auth/user.json` for the other projects.
 *
 *   E2E_USERNAME=... E2E_PASSWORD=... npx playwright test
 *
 * Credentials come from the environment only; never commit them.
 */
import { expect, test as setup } from '@playwright/test'

const STORAGE = '.auth/user.json'

setup('authenticate', async ({ page }) => {
  const username = process.env.E2E_USERNAME
  const password = process.env.E2E_PASSWORD
  setup.skip(!username || !password, 'Set E2E_USERNAME and E2E_PASSWORD to run the signed-in specs.')

  await page.goto('/auth/sign-in')
  await page.getByPlaceholder(/employee id|email/i).fill(username)
  await page.getByPlaceholder(/password/i).fill(password)
  await page.getByRole('button', { name: /sign in|log in/i }).click()
  await page.waitForURL((url) => !url.pathname.startsWith('/auth/'), { timeout: 30000 })
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('sec_access_token'))).toBeTruthy()
  await page.context().storageState({ path: STORAGE })
})
