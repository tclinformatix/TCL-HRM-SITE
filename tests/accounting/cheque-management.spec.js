const { test } = require('@playwright/test');
const { captureAccountingScreenshot, navigateAndSettle } = require('../utils/screenshot-helper');

test.describe('Cheque Management Feature', () => {
  test('Cheque Management Tabs and Registers', async ({ page }, testInfo) => {
    // 1. Cheque Register
    await navigateAndSettle(page, '/accounting/cheque-management');
    await captureAccountingScreenshot(page, testInfo, 'cheque-management', '01-cheque-register');

    // 2. PDC Register
    const pdcTab = page.locator('button:has-text("PDC"), a:has-text("PDC")').first();
    if (await pdcTab.isVisible({ timeout: 2000 }).catch(() => false)) {
      await pdcTab.click();
      await page.waitForTimeout(1000);
      await captureAccountingScreenshot(page, testInfo, 'cheque-management', '02-pdc-register');
    }

    // 3. Cheque Books
    const booksTab = page.locator('button:has-text("Cheque Book"), a:has-text("Cheque Book")').first();
    if (await booksTab.isVisible({ timeout: 2000 }).catch(() => false)) {
      await booksTab.click();
      await page.waitForTimeout(1000);
      await captureAccountingScreenshot(page, testInfo, 'cheque-management', '03-cheque-books');
    }

    // 4. Deposit Slips
    const slipsTab = page.locator('button:has-text("Deposit"), a:has-text("Deposit")').first();
    if (await slipsTab.isVisible({ timeout: 2000 }).catch(() => false)) {
      await slipsTab.click();
      await page.waitForTimeout(1000);
      await captureAccountingScreenshot(page, testInfo, 'cheque-management', '04-deposit-slips');
    }
  });
});
