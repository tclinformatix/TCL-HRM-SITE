const { test } = require('@playwright/test');
const { captureAccountingScreenshot, navigateAndSettle } = require('../utils/screenshot-helper');

test.describe('Receipt Management Feature', () => {
  test('Receipts List View', async ({ page }, testInfo) => {
    await navigateAndSettle(page, '/accounting/receipt-management');
    await captureAccountingScreenshot(page, testInfo, 'receipt-management', '01-receipts-list');
  });

  test('Receipt Detail View', async ({ page }, testInfo) => {
    await navigateAndSettle(page, '/accounting/receipt-management/1');
    await captureAccountingScreenshot(page, testInfo, 'receipt-management', '02-receipt-detail');
  });
});
