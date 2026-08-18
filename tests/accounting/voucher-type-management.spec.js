const { test } = require('@playwright/test');
const { captureAccountingScreenshot, navigateAndSettle } = require('../utils/screenshot-helper');

test.describe('Voucher Type Management Feature', () => {
  test('Voucher Types List View', async ({ page }, testInfo) => {
    await navigateAndSettle(page, '/accounting/voucher-type-management');
    await captureAccountingScreenshot(page, testInfo, 'voucher-type-management', '01-types-overview');
  });
});
