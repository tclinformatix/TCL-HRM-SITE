/**
 * Payroll — 11 My Payroll (new on staging, Dec 2026): an employee's own payslips. Read-only.
 * Every call is faked; the data follows what `/payroll-records/mine/...` answers.
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import { RECORD, TOTALS, list, mockMyPayroll } from '../helpers/payroll_record_mocks';
import {
  createRestrictedPayrollContext,
  setupPayrollMockRoutes,
  assertPermissionDenied,
  assertUnauthenticatedRedirect,
  assertZeroHorizontalOverflow,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/payroll_test_base';

const ROUTE = '/salary/my-payroll';

async function open(page, answers = {}) {
  await setupPayrollMockRoutes(page);
  const hits = await mockMyPayroll(page, answers);
  await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
  return hits;
}
const body = (page) => page.locator('body');
const row = (page) => page.locator('tbody tr').filter({ hasText: 'July 2026' }).first();

test.describe('Payroll — 11 My Payroll', () => {
  test('TC-MYPAY-001: shows my payslips and money', async ({ page }) => {
    await open(page);
    await expect(body(page)).toContainText('My Payroll');
    await expect(row(page)).toBeVisible({ timeout: 20000 });
    await expect(body(page)).toContainText('44,000.00');
  });

  test('TC-MYPAY-002: never tells the server whose payroll to show, and only reads', async ({ page }) => {
    const hits = await open(page);
    await expect(row(page)).toBeVisible({ timeout: 20000 });
    for (const hit of hits) {
      expect(Object.keys(hit.query)).not.toContain('employee_id');
      expect(['GET', 'OPTIONS']).toContain(hit.method);
    }
  });

  test('TC-MYPAY-003: a row opens the payslip', async ({ page }) => {
    await open(page);
    await row(page).click({ timeout: 20000 });
    const modal = page.locator('.modal.show').last();
    await expect(modal).toContainText('4,000.00', { timeout: 15000 });
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();
  });

  test('TC-MYPAY-004: no payslips yet is said plainly', async ({ page }) => {
    await open(page, { '': list([], { totals: { ...TOTALS, records: 0 } }) });
    await expect(body(page)).toContainText('No payslips yet', { timeout: 20000 });
  });

  test('TC-MYPAY-005: a server error shows a warning, not a crashed page', async ({ page }) => {
    await open(page, { '': 500 });
    await expect(page.locator('.alert-warning').first()).toBeVisible({ timeout: 30000 });
    await expect(body(page)).not.toContainText('Something Went Wrong');
  });

  for (const [allowed, label] of [[true, 'shows'], [false, 'hides']]) {
    test(`TC-MYPAY-006-${label}: History PDF ${label} with export = ${allowed}`, async ({ browser }) => {
      const { context, page } = await createRestrictedPayrollContext(
        browser, { 'my-payroll': { view: true, export: allowed } }, (p) => mockMyPayroll(p));
      try {
        await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
        await expect(row(page)).toBeVisible({ timeout: 20000 });
        await expect(page.getByRole('button', { name: /History PDF/ })).toHaveCount(allowed ? 1 : 0);
      } finally {
        await context.close();
      }
    });
  }

  test('TC-MYPAY-007: without view permission nothing is shown', async ({ browser }) => {
    const { context, page } = await createRestrictedPayrollContext(
      browser, { 'my-payroll': { view: false, export: false } }, (p) => mockMyPayroll(p));
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, RECORD.run.pay_period.period_name);
    } finally {
      await context.close();
    }
  });

  test('TC-MYPAY-008: a visitor who is not signed in is sent to sign in', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-MYPAY-009: fits phones, tablets, laptops and desktops', async ({ page }) => {
    await open(page);
    await expect(row(page)).toBeVisible({ timeout: 20000 });
    for (const vp of Object.values(RESPONSIVE_VIEWPORTS).flat()) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(300);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });
});
