const { test } = require('@playwright/test');
const { captureAccountingScreenshot, navigateAndSettle } = require('../utils/screenshot-helper');

test.describe('Payables Reports Feature', () => {
  test('Payables Reports - AP Aging, GR-IR, VAT, AIT', async ({ page }, testInfo) => {
    // 1. AP Aging Tab
    await navigateAndSettle(page, '/accounting/payables-reports?tab=ap-aging');
    await captureAccountingScreenshot(page, testInfo, 'payables-reports', '01-ap-aging-tab');

    // 2. GR-IR Tab
    await navigateAndSettle(page, '/accounting/payables-reports?tab=gr-ir');
    await captureAccountingScreenshot(page, testInfo, 'payables-reports', '02-gr-ir-tab');

    // 3. Input VAT Tab
    await navigateAndSettle(page, '/accounting/payables-reports?tab=vat');
    await captureAccountingScreenshot(page, testInfo, 'payables-reports', '03-input-vat-tab');

    // 4. AIT Withheld Tab
    await navigateAndSettle(page, '/accounting/payables-reports?tab=ait');
    await captureAccountingScreenshot(page, testInfo, 'payables-reports', '04-ait-withheld-tab');
  });
});
