/**
 * Signs in once before the UI tests and saves the session to `.auth/user.json`,
 * which every viewport project in playwright.config.js loads.
 *
 * Credentials come from E2E_USERNAME and E2E_PASSWORD (tests/hrm-system-tests/.env); never commit them.
 */
const { test: setup, expect } = require('@playwright/test');

const STORAGE = '.auth/user.json';

setup('authenticate', async ({ page }) => {
  const username = process.env.E2E_USERNAME;
  const password = process.env.E2E_PASSWORD;
  setup.skip(!username || !password, 'Set E2E_USERNAME and E2E_PASSWORD to run the signed-in specs.');

  await page.goto('/auth/sign-in');
  await page.getByPlaceholder(/employee id|email/i).fill(username);
  await page.getByPlaceholder(/password/i).fill(password);
  await page.getByRole('button', { name: /sign in|log in/i }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/auth/'), { timeout: 30000 });
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('sec_access_token'))).toBeTruthy();
  await page.context().storageState({ path: STORAGE });
});
