const { test } = require('@playwright/test');
const { captureAccountingScreenshot, navigateAndSettle } = require('../utils/screenshot-helper');

test.describe('Accounting Reports Feature', () => {
  test('Financial Reports - Account Movement', async ({ page }, testInfo) => {
    await navigateAndSettle(page, '/accounting/accounting-reports');
    await captureAccountingScreenshot(page, testInfo, 'accounting-reports', '01-financial-reports-movement');
  });

  test('General Ledger Detail Page', async ({ page }, testInfo) => {
    // Navigate directly to General Ledger detail for an account or default to account ID 1
    await navigateAndSettle(page, '/accounting/accounting-reports/general-ledger/1');
    await captureAccountingScreenshot(page, testInfo, 'accounting-reports', '02-general-ledger-detail');
  });
});
