const { test } = require('@playwright/test');
const { captureAccountingScreenshot, navigateAndSettle } = require('../utils/screenshot-helper');

test.describe('Cash Management Feature', () => {
  test('Cash Position & Management Overview', async ({ page }, testInfo) => {
    await navigateAndSettle(page, '/accounting/cash-management');
    await captureAccountingScreenshot(page, testInfo, 'cash-management', '01-overview');
  });
});
