/**
 * Payroll — 06 Payroll Records (rebuilt on staging, Dec 2026).
 * One page with four tabs: By Pay Period, By Payroll Run, By Employee, Compare Periods. Read-only.
 * Every call is faked; the data follows what `/payroll-records/browse/...` answers.
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import { RUN, TOTALS, RECORD, list, mockRecords } from '../helpers/payroll_record_mocks';
import {
  createRestrictedPayrollContext,
  setupPayrollMockRoutes,
  assertPermissionDenied,
  assertUnauthenticatedRedirect,
  assertZeroHorizontalOverflow,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/payroll_test_base';

const ROUTE = '/payroll/payroll-record-management';
async function open(page, answers = {}, query = '') {
  await setupPayrollMockRoutes(page);
  const hits = await mockRecords(page, answers);
  await page.goto(`${ROUTE}${query}`, { waitUntil: 'domcontentloaded' });
  return hits;
}
const body = (page) => page.locator('body');
const asked = (hits, path) => hits.filter((h) => h.path === path);

test.describe('Payroll — 06 Payroll Records', () => {
  test('TC-PREC-001: opens on the newest pay period with its people and money', async ({ page }) => {
    const hits = await open(page);
    await expect(body(page)).toContainText('Payroll Records');
    await expect(body(page)).toContainText('Test Person', { timeout: 20000 });
    await expect(body(page)).toContainText('44,000.00');
    expect(asked(hits, '')[0].query.pay_period_id).toBe('5');
    expect(asked(hits, '')[0].query.company_id).toBeTruthy();
  });

  test('TC-PREC-002: the four tabs are offered', async ({ page }) => {
    await open(page);
    for (const tab of ['By Pay Period', 'By Payroll Run', 'By Employee', 'Compare Periods']) {
      await expect(page.getByText(tab, { exact: true }).first()).toBeVisible({ timeout: 20000 });
    }
  });

  test('TC-PREC-003: By Payroll Run lists runs and opens one', async ({ page }) => {
    const hits = await open(page, {}, '?tab=run');
    await expect(body(page)).toContainText('July Main', { timeout: 20000 });
    await page.locator('tbody tr').filter({ hasText: 'July Main' }).first().click();
    await expect.poll(() => asked(hits, '').map((h) => h.query.payroll_run_id), { timeout: 15000 }).toContain('7');
    await expect(body(page)).toContainText('Test Person');
  });

  test('TC-PREC-004: By Employee asks for an employee before loading anything', async ({ page }) => {
    const hits = await open(page, {}, '?tab=employee');
    await expect(body(page)).toContainText('Choose an employee', { timeout: 20000 });
    expect(asked(hits, '')).toHaveLength(0);
    expect(asked(hits, 'forecast/')).toHaveLength(0);
  });

  test('TC-PREC-005: Compare Periods says when there is nothing earlier', async ({ page }) => {
    await open(page, {}, '?tab=compare');
    await expect(body(page)).toContainText('Nothing earlier to compare with', { timeout: 20000 });
  });

  test('TC-PREC-006: a row opens the payslip with its payment and hold', async ({ page }) => {
    await open(page);
    await page.locator('tbody tr').filter({ hasText: 'Test Person' }).first().click({ timeout: 20000 });
    const modal = page.locator('.modal.show').last();
    await expect(modal).toContainText('On hold: Dispute', { timeout: 15000 });
    await expect(modal).toContainText('4,000.00');
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();
  });

  test('TC-PREC-007: payroll that is not approved yet is marked', async ({ page }) => {
    const draft = { ...RECORD, run: { ...RUN, status: 'CALCULATED', status_display: 'Calculated', is_final: false } };
    await open(page, {
      '': list([draft], { totals: { ...TOTALS, not_final_records: 1, not_final_net: '44000.00' }, subject: {} }),
    });
    await expect(body(page)).toContainText('Not final yet', { timeout: 20000 });
  });

  test('TC-PREC-008: unusual pay says why', async ({ page }) => {
    const flagged = {
      ...RECORD, net_payable: '18000.00', flags: ['LARGE_CHANGE'],
      earlier: { period_name: 'June 2026', net: '30000.00', period_net: '18000.00', change_percent: -40 },
    };
    await open(page, { '': list([flagged], { totals: TOTALS, subject: {}, flags: { ANY: 1, LARGE_CHANGE: 1 } }) });
    await expect(body(page)).toContainText('Down 40%', { timeout: 20000 });
  });

  test('TC-PREC-009: no payroll in any period is said plainly', async ({ page }) => {
    const hits = await open(page, { periods: [] });
    await expect(body(page)).toContainText('No payroll records yet', { timeout: 20000 });
    expect(asked(hits, '')).toHaveLength(0);
  });

  test('TC-PREC-010: a server error is shown without breaking the page', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const hits = await open(page, { '': 500 });
    await expect.poll(() => asked(hits, '').length, { timeout: 20000 }).toBeGreaterThan(0);
    await page.waitForTimeout(1500);
    await expect(body(page)).not.toContainText(/Application error|Unhandled Runtime Error/i);
    expect(errors).toEqual([]);
  });

  test('TC-PREC-011: the page only reads', async ({ page }) => {
    const hits = await open(page);
    await expect(body(page)).toContainText('Test Person', { timeout: 20000 });
    expect(hits.filter((h) => h.method !== 'GET' && h.method !== 'OPTIONS')).toEqual([]);
  });

  for (const [allowed, label] of [[true, 'shows'], [false, 'hides']]) {
    test(`TC-PREC-012-${label}: Download ${label} with export = ${allowed}`, async ({ browser }) => {
      const { context, page } = await createRestrictedPayrollContext(
        browser, { 'payroll-record-management': { view: true, export: allowed } }, (p) => mockRecords(p));
      try {
        await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
        await expect(body(page)).toContainText('Test Person', { timeout: 20000 });
        await expect(page.getByRole('button', { name: /^Download$/ })).toHaveCount(allowed ? 1 : 0);
      } finally {
        await context.close();
      }
    });
  }

  test('TC-PREC-013: without view permission nothing is shown', async ({ browser }) => {
    const { context, page } = await createRestrictedPayrollContext(
      browser, { 'payroll-record-management': { view: false, export: false } }, (p) => mockRecords(p));
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Test Person');
    } finally {
      await context.close();
    }
  });

  test('TC-PREC-014: a visitor who is not signed in is sent to sign in', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-PREC-015: fits phones, tablets, laptops and desktops', async ({ page }) => {
    await open(page);
    await expect(body(page)).toContainText('Test Person', { timeout: 20000 });
    for (const vp of Object.values(RESPONSIVE_VIEWPORTS).flat()) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(300);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });
});
