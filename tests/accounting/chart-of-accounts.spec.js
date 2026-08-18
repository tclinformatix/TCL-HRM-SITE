const { test } = require('@playwright/test');
const { captureAccountingScreenshot, navigateAndSettle } = require('../utils/screenshot-helper');

test.describe('Chart of Accounts Feature', () => {
  test('Chart of Accounts Tree and Table View', async ({ page }, testInfo) => {
    await navigateAndSettle(page, '/accounting/chart-of-accounts');
    await captureAccountingScreenshot(page, testInfo, 'chart-of-accounts', '01-account-tree-overview');
  });
});
