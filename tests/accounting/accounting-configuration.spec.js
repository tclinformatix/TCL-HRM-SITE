const { test, expect } = require('@playwright/test');
const { captureAccountingScreenshot, navigateAndSettle } = require('../utils/screenshot-helper');

test.describe('Accounting Configuration Feature', () => {
  test('Accounting Configuration Overview and Steps', async ({ page }, testInfo) => {
    await navigateAndSettle(page, '/accounting/accounting-configuration');

    // Screenshot main overview
    await captureAccountingScreenshot(page, testInfo, 'accounting-configuration', '01-setup-overview');

    // Check if there are setup steps / cards to explore
    const stepCards = page.locator('.card .btn, a[href*="step="]').first();
    if (await stepCards.isVisible({ timeout: 2000 }).catch(() => false)) {
      await stepCards.click();
      await page.waitForTimeout(1000);
      await captureAccountingScreenshot(page, testInfo, 'accounting-configuration', '02-step-detail');
    }
  });
});
