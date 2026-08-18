const { test } = require('@playwright/test');
const { captureAccountingScreenshot, navigateAndSettle } = require('../utils/screenshot-helper');

test.describe('Electronic Banking Feature', () => {
  test('Electronic Banking EFT Instructions Overview', async ({ page }, testInfo) => {
    await navigateAndSettle(page, '/accounting/electronic-banking');
    await captureAccountingScreenshot(page, testInfo, 'electronic-banking', '01-overview');
  });
});
