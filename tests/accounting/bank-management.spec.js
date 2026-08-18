const { test } = require('@playwright/test');
const { captureAccountingScreenshot, navigateAndSettle } = require('../utils/screenshot-helper');

test.describe('Bank Management Feature', () => {
  test('Banks Tab and Bank Accounts Tab', async ({ page }, testInfo) => {
    // 1. Banks Tab
    await navigateAndSettle(page, '/accounting/bank-management?tab=banks');
    await captureAccountingScreenshot(page, testInfo, 'bank-management', '01-banks-tab');

    // 2. Bank Accounts Tab
    const accountsTabButton = page.locator('button:has-text("Bank Accounts"), a:has-text("Bank Accounts")').first();
    if (await accountsTabButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      await accountsTabButton.click();
      await page.waitForTimeout(1200);
    } else {
      await navigateAndSettle(page, '/accounting/bank-management?tab=accounts');
    }
    await captureAccountingScreenshot(page, testInfo, 'bank-management', '02-bank-accounts-tab');
  });
});
