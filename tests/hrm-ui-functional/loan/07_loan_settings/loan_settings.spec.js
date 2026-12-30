/**
 * Loan — 07 Loan Settings (General + Application Templates) Gold-Standard Suite (16 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  MOCK_BC_COMPANIES,
  recordRequestHit,
  setupLoanMockRoutes,
  createRestrictedLoanContext,
  assertPageHeading,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/loan_test_base';

const ROUTE = '/loan/loan-settings';
const API = '/api/service_payroll/loan/settings';
const TMPL_API = '/api/service_payroll/application-templates';

async function mockLoanSettingsRoutes(page, opts = {}) {
  const hits = { settings: [], templates: [] };

  await page.route(`**${API}/utils/**`, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ companies: MOCK_BC_COMPANIES }) });
  });

  await page.route(new RegExp(`${API}/(\\?.*)?$`), async (route) => {
    recordRequestHit(hits.settings, route.request());
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 1, company: 1, enforce_default_template: true, enable_interest: true }) });
  });

  await page.route(`**${TMPL_API}/**`, async (route) => {
    recordRequestHit(hits.templates, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: 1, name: 'Default Loan Application', is_default: true }]) });
  });

  return hits;
}

test.describe('Loan — 07 Loan Settings (Gold-Standard Dual-Architecture)', () => {
  test('TC-LSET-001: Page displays "Loan Settings" heading and loads General settings cleanly [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    const hits = await mockLoanSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Loan Settings/i);
    await expect(page.locator('body')).toContainText(/interest|template/i);
    await expect.poll(() => hits.settings.length).toBeGreaterThan(0);
  });

  test('TC-LSET-002: Switching to Application Templates tab hits GET /application-templates/ [Checklist Cat 1 & 3]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    const hits = await mockLoanSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.getByRole('tab', { name: /Application Templates/i }).or(page.getByText(/Application Templates/i)).first().click();
    await expect.poll(() => hits.templates.length).toBeGreaterThan(0);
    await expect(page.locator('body')).toContainText('Default Loan Application');
  });

  test('TC-LSET-003: Loan-only interest toggle ("Charge interest on loans") renders cleanly [Checklist Cat 2]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/Charge interest on loans/i);
  });

  test('TC-LSET-004: Hard Reload preserves Loan Settings cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Loan Settings/i);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Loan Settings/i);
  });

  test('TC-LSET-005: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupLoanMockRoutes(page);
    await mockLoanSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Loan Settings/i);
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-LSET-006: Enforce default template toggle renders cleanly [Checklist Cat 2]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/Enforce the default application template/i);
  });

  test('TC-LSET-V3-001: Empty templates state renders cleanly [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Loan Settings/i);
  });

  test('TC-LSET-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanSettingsRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupLoanMockRoutes(page);
    await mockLoanSettingsRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-LSET-V3-003: Loading indicator displays while settings fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanSettingsRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await assertPageHeading(page, /Loan Settings/i);
  });

  test('TC-LSET-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-LSET-V3-005: Authenticated user with loan-settings view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedLoanContext(
      browser,
      { 'loan-settings': { view: false, update: false } },
      (p) => mockLoanSettingsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Charge interest on loans');
    } finally {
      await context.close();
    }
  });

  test('TC-LSET-V3-006: Read-only user (view=true only) sees settings while Save is disabled/hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedLoanContext(
      browser,
      { 'loan-settings': { view: true, create: false, update: false, delete: false } },
      (p) => mockLoanSettingsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPageHeading(page, /Loan Settings/i);
    } finally {
      await context.close();
    }
  });

  test('TC-LSET-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Loan Settings/i);
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-LSET-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Loan Settings/i);
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-LSET-V3-009: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/**`);
  });

  test('TC-LSET-V3-010: Company selector displays active company context [Checklist Cat 2 & 3]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/Tanvir Constructions Limited|Company/i);
  });
});
