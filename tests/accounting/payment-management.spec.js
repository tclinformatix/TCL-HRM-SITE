const { test } = require('@playwright/test');
const { captureAccountingScreenshot, navigateAndSettle } = require('../utils/screenshot-helper');

test.describe('Payment Management Feature', () => {
  test('Payment Register List View', async ({ page }, testInfo) => {
    await navigateAndSettle(page, '/accounting/payment-management');
    await captureAccountingScreenshot(page, testInfo, 'payment-management', '01-register-list');
  });

  test('Payment Detail View', async ({ page }, testInfo) => {
    // Navigate to payment detail (e.g. ID 1 or first available record)
    await navigateAndSettle(page, '/accounting/payment-management/1');
    await captureAccountingScreenshot(page, testInfo, 'payment-management', '02-payment-detail');
  });
});
