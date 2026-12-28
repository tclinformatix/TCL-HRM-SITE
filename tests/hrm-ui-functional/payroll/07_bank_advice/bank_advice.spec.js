/**
 * Payroll — 07 Bank Advice & Bank Advice Templates Gold-Standard Suite (16 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_BANK_ADVICES,
  MOCK_BANK_ADVICE_TEMPLATES,
  paginated,
  recordRequestHit,
  setupPayrollMockRoutes,
  createRestrictedPayrollContext,
  assertPageHeading,
  assertTableCardTitle,
  assertSingleVisibleTable,
  assertBcTableHeaders,
  getBcTableSearchInput,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertInvalidDetailIdResilience,
  assertMidSession401Resilience,
  assertXssSafe,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/payroll_test_base';

const ROUTE = '/payroll/bank-advice';
const TEMPLATES_ROUTE = '/payroll/bank-advice-templates';
const API = '/api/service_payroll/payroll/bank-advice';
const TMPL_API = '/api/service_payroll/payroll/bank-advice-templates';

async function mockBankAdviceRoutes(page, opts = {}) {
  const hits = { list: [], detail: [], templates: [] };
  const rows = opts.rows ?? MOCK_BANK_ADVICES;

  await page.route('**/api/service_payroll/payroll/disbursement-settings/utils/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ companies: MOCK_BC_COMPANIES }) });
  });

  await page.route(`**${TMPL_API}/**`, async (route) => {
    recordRequestHit(hits.templates, route.request());
    if (route.request().url().includes('/placeholders/')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BANK_ADVICE_TEMPLATES) });
  });

  await page.route(new RegExp(`${API}/(\\d+)/?$`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    if (route.request().url().includes('/999999/')) {
      return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BANK_ADVICES[0]) });
  });

  await page.route(new RegExp(`${API}/\\?.*|${API}/?$`), async (route) => {
    recordRequestHit(hits.list, route.request());
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rows) });
  });

  return hits;
}

test.describe('Payroll — 07 Bank Advice & Templates (Gold-Standard Dual-Architecture)', () => {
  test('TC-BA-001: Page displays "Bank Advice" heading and loads advice register cleanly [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    const hits = await mockBankAdviceRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Bank Advice/i);
    await expect(page.locator('table:visible tbody')).toContainText('BA-2026-12-001');
    expect(hits.list.length).toBeGreaterThan(0);
  });

  test('TC-BA-002: Table renders single visible table with 6 ordered columns and search API [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    const hits = await mockBankAdviceRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('BA-2026-12-001');
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Bank Advices|All Records/i);
    await assertBcTableHeaders(page, ['Reference', 'Bank', 'Covers', 'Pay Period', 'Amount', 'Status']);
    const search = getBcTableSearchInput(page);
    await search.fill('BA-2026');
    await expect.poll(() => hits.list.some((h) => h.searchParams.get('search') === 'BA-2026')).toBe(true);
  });

  test('TC-BA-003: Clicking row opens Bank Advice Details (/601) and hits GET /bank-advice/601/ [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    const hits = await mockBankAdviceRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.locator('table:visible tbody tr').first().locator('td').first().click();
    await expect(page).toHaveURL(/\/bank-advice\/601/, { timeout: 10000 });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);
    await expect(page.locator('body')).toContainText('BA-2026-12-001');
  });

  test('TC-BA-004: Bank Advice Templates studio (/payroll/bank-advice-templates) renders cleanly [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    const hits = await mockBankAdviceRoutes(page);
    await page.goto(TEMPLATES_ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Bank Advice Templates/i);
    await expect.poll(() => hits.templates.length).toBeGreaterThan(0);
  });

  test('TC-BA-005: Hard Reload preserves list cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockBankAdviceRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('BA-2026-12-001');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('BA-2026-12-001');
  });

  test('TC-BA-006: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupPayrollMockRoutes(page);
    await mockBankAdviceRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('BA-2026-12-001');
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-BA-V3-001: Empty list renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockBankAdviceRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Bank Advice/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-BA-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockBankAdviceRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupPayrollMockRoutes(page);
    await mockBankAdviceRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-BA-V3-003: Loading spinner appears while fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockBankAdviceRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('BA-2026-12-001');
  });

  test('TC-BA-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-BA-V3-005: Authenticated user with bank-advice view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedPayrollContext(
      browser,
      { 'bank-advice': { view: false } },
      (p) => mockBankAdviceRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'BA-2026-12-001');
    } finally {
      await context.close();
    }
  });

  test('TC-BA-V3-006: Read-only user (view=true only) sees list cleanly [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedPayrollContext(
      browser,
      { 'bank-advice': { view: true, create: false, update: false, delete: false, export: false } },
      (p) => mockBankAdviceRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('BA-2026-12-001');
    } finally {
      await context.close();
    }
  });

  test('TC-BA-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockBankAdviceRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('BA-2026-12-001');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-BA-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockBankAdviceRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('BA-2026-12-001');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-BA-V3-009: Invalid ID (/999999 -> 404) & Mid-session HTTP 401 expiry degrade gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockBankAdviceRoutes(page);
    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/**`);
  });

  test('TC-BA-V3-010: XSS & special character search safety [Checklist Cat 4 & 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockBankAdviceRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('BA-2026-12-001');
    await assertXssSafe(page, getBcTableSearchInput(page), XSS_TEST_PAYLOAD);
  });
});
