const { test } = require('@playwright/test');
const { captureAccountingScreenshot, navigateAndSettle } = require('../utils/screenshot-helper');

test.describe('Voucher Management Feature', () => {
  test('Voucher Management Register and List View', async ({ page }, testInfo) => {
    await navigateAndSettle(page, '/accounting/voucher-management');
    await captureAccountingScreenshot(page, testInfo, 'voucher-management', '01-register-overview');
  });
});
