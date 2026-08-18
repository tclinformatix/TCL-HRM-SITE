const { test } = require('@playwright/test');
const { captureAccountingScreenshot, navigateAndSettle } = require('../utils/screenshot-helper');

test.describe('Voucher Details Feature', () => {
  test('Voucher Entry Detail View', async ({ page }, testInfo) => {
    await navigateAndSettle(page, '/accounting/voucher-details/1');
    await captureAccountingScreenshot(page, testInfo, 'voucher-details', '01-entry-detail');
  });
});
