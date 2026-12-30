/**
 * Payroll — design review of every payroll page, with a faked server:
 *   1. nothing on screen reads "undefined", "NaN", "null" or "[object Object]"
 *   2. no sideways scrolling on a wide desktop, a laptop or a phone
 *   3. filters and the fields of each create form line up, and nothing is written twice
 * Set DESIGN_SHOTS to a folder to keep a picture of every page and form for review by eye.
 */
import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  MOCK_BC_COMPANIES, MOCK_COMPANY_LOCATIONS, MOCK_PAY_PERIODS, MOCK_PAYROLL_GROUPS, MOCK_PAYROLL_RUNS,
  MOCK_PAYROLL_RECORDS, MOCK_BANK_ADVICES, MOCK_BANK_ADVICE_TEMPLATES, MOCK_TAX_BRACKETS,
  paginated, setupPayrollMockRoutes,
} from '../helpers/payroll_test_base';
import { mockRecords, mockMyPayroll } from '../helpers/payroll_record_mocks';

const formLayout = require('../../../hrm-shared/layout/field_alignment');
const filterLayoutProblems = require('../../../hrm-shared/layout/filter_layout');

const PAGES = [
  '/payroll/payroll-settings', '/payroll/pay-period', '/payroll/payroll-groups', '/payroll/payroll-run-management',
  '/payroll/payroll-approval', '/payroll/payroll-signatory', '/payroll/payroll-disbursement',
  '/payroll/payroll-record-management', '/payroll/bank-advice', '/payroll/bank-advice-templates',
  '/payroll/payroll-reports', '/payroll/tax-management', '/salary/my-payroll',
];

const LISTS = [
  [/pay-periods?\//, MOCK_PAY_PERIODS], [/payroll-groups?\//, MOCK_PAYROLL_GROUPS], [/payroll-runs?\//, MOCK_PAYROLL_RUNS],
  [/payroll-records\//, MOCK_PAYROLL_RECORDS], [/bank-advice-templates?\//, MOCK_BANK_ADVICE_TEMPLATES],
  [/bank-advices?\//, MOCK_BANK_ADVICES], [/tax-brackets?\//, MOCK_TAX_BRACKETS],
];

async function fakePayroll(page) {
  await setupPayrollMockRoutes(page);
  await page.route('**/api/service_payroll/**', async (route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    const json = (status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (request.method() !== 'GET') return json(400, { error: 'Faked: nothing is saved.' });
    if (/\/utils\/?$/.test(pathname)) {
      return json(200, {
        companies: MOCK_BC_COMPANIES,
        locations: paginated(MOCK_COMPANY_LOCATIONS),
        pay_periods: paginated(MOCK_PAY_PERIODS),
      });
    }
    const found = LISTS.find(([pattern]) => pattern.test(pathname));
    return json(200, paginated(found ? found[1] : []));
  });
  // Registered last, so these win: the records pages need their own shape.
  await mockRecords(page);
  await mockMyPayroll(page);
}

async function open(page, url) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await fakePayroll(page);
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  await page.locator('button:visible, a.btn:visible').first().waitFor({ timeout: 20000 });
  await page.locator('.spinner-border:visible').first().waitFor({ state: 'hidden', timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(2500);
  // The app's own error screen raises no script error, so every other check would pass on it.
  await expect(page.locator('body'), 'the page crashed').not.toContainText('Something Went Wrong', { timeout: 1000 });
  return errors;
}

const shot = async (page, name) => {
  if (process.env.DESIGN_SHOTS) await page.screenshot({ path: `${process.env.DESIGN_SHOTS}/${name}.png`, fullPage: true });
};
const slug = (url) => url.replace(/^\//, '').replace(/\W+/g, '_');
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

for (const url of PAGES) {
  test.describe(url, () => {
    test(`TC-PDES-TEXT: no broken values or script errors on ${url}`, async ({ page }) => {
      const errors = await open(page, url);
      await shot(page, `${slug(url)}__page`);
      const text = await page.locator('body').innerText();
      expect(text.match(/\[object Object\]|\bundefined\b|\bNaN\b|\bnull\b|Invalid Date/g) || []).toEqual([]);
      expect(errors, 'script errors').toEqual([]);
    });

    test(`TC-PDES-WIDTH: fits desktop, laptop and phone: ${url}`, async ({ page }) => {
      await open(page, url);
      for (const [name, width, height] of [['desktop', 1920, 1080], ['laptop', 1366, 768], ['phone', 375, 812]]) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(600);
        expect.soft(await sideways(page), `sideways scroll on a ${name}`).toBeLessThanOrEqual(16);
      }
      await shot(page, `${slug(url)}__phone`);
    });

    test(`TC-PDES-FORM: filters and create form line up: ${url}`, async ({ page }) => {
      await open(page, url);
      const filters = page.locator('.card-header').filter({ hasText: /^\s*Filters/ }).first();
      if (await filters.count()) {
        await filters.click();
        await page.waitForTimeout(600);
        expect.soft(await page.evaluate(filterLayoutProblems), 'filter layout').toEqual([]);
        await shot(page, `${slug(url)}__filters`);
      }
      // The page's main button; small ones tucked under "More Actions" are covered until it is opened.
    const create = page.getByRole('button', { name: /^\s*(create|add|new|generate)\b/i })
      .and(page.locator('.btn-primary')).first();
      if (!(await create.count()) || !(await create.isEnabled())) return;
      await create.click();
      const modal = page.locator('.modal.show').last();
      if (!(await modal.waitFor({ state: 'visible', timeout: 6000 }).then(() => true, () => false))) return;
      await page.waitForTimeout(1200);
      await shot(page, `${slug(url)}__form`);
      const layout = await page.evaluate(formLayout);
      test.info().annotations.push({ type: 'modal', description: `${layout.title} | ${layout.width}px` });
      console.log(`MODAL ${url} | ${layout.title} | ${layout.width}px | ${layout.labels.length} fields`);
      expect.soft(layout.misaligned, 'fields on one line').toEqual([]);
      expect.soft(layout.repeated, 'written twice').toEqual([]);
    });
  });
}
