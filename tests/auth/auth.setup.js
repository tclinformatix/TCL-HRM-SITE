const { test: setup, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const authFile = '.auth/user.json';

setup('authenticate user', async ({ page }) => {
  // Ensure .auth directory exists
  const authDir = path.dirname(authFile);
  if (!fs.existsSync(authDir)) {
    fs.mkdirSync(authDir, { recursive: true });
  }

  console.log('Navigating to sign-in page...');
  await page.goto('/auth/sign-in', { waitUntil: 'domcontentloaded' });

  // Wait for the login form to be visible
  await expect(page.locator('input[name="identifier"]')).toBeVisible({ timeout: 15000 });

  console.log('Entering credentials for TCL10001...');
  await page.fill('input[name="identifier"]', 'TCL10001');
  await page.fill('input[name="password"]', 'TCL@TCL10001');

  // Submit the form
  await page.click('button[type="submit"]');

  // Wait for authentication tokens to appear in localStorage or navigation to dashboard
  await page.waitForFunction(() => {
    return localStorage.getItem('access_token') || localStorage.getItem('user_data') || window.location.pathname.includes('/dashboards');
  }, { timeout: 25000 });

  // Give a small moment to ensure cookies/storage are fully synced
  await page.waitForTimeout(2000);

  // Save the authentication state
  await page.context().storageState({ path: authFile });
  console.log('Authentication state saved successfully to', authFile);
});
