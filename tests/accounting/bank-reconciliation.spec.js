const { test } = require('@playwright/test');
const { captureAccountingScreenshot, navigateAndSettle } = require('../utils/screenshot-helper');

test.describe('Bank Reconciliation Feature', () => {
  test('Bank Reconciliation Overview', async ({ page }, testInfo) => {
    await navigateAndSettle(page, '/accounting/bank-reconciliation');
    await captureAccountingScreenshot(page, testInfo, 'bank-reconciliation', '01-overview');
  });
});
