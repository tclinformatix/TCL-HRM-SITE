const { test } = require('@playwright/test');
const { captureAccountingScreenshot, navigateAndSettle } = require('../utils/screenshot-helper');

test.describe('Payroll Accounting Config Feature', () => {
  test('Payroll Accounting Configuration Tabs', async ({ page }, testInfo) => {
    // 1. Accounts Tab
    await navigateAndSettle(page, '/accounting/payroll-accounting-config?tab=accounts');
    await captureAccountingScreenshot(page, testInfo, 'payroll-accounting-config', '01-accounts-tab');

    // 2. Component Accounts Tab
    await navigateAndSettle(page, '/accounting/payroll-accounting-config?tab=components');
    await captureAccountingScreenshot(page, testInfo, 'payroll-accounting-config', '02-components-tab');

    // 3. Location Cost Centres Tab
    await navigateAndSettle(page, '/accounting/payroll-accounting-config?tab=locations');
    await captureAccountingScreenshot(page, testInfo, 'payroll-accounting-config', '03-locations-tab');
  });
});
