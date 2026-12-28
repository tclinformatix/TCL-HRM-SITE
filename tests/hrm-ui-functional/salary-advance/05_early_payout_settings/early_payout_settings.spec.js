/**
 * Salary Advance — 05 Early Payout Settings Gold-Standard Suite (14 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 * RBAC Feature Key: `payroll-payment-collection-settings`.
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  MOCK_BC_COMPANIES,
  recordRequestHit,
  setupSalaryAdvanceMockRoutes,
  createRestrictedSalaryAdvanceContext,
  assertPageHeading,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/salary_advance_test_base';

const ROUTE = '/salary/early-payout-settings';
const API = '/api/service_payroll/payroll-payment-collection/settings';
const TMPL_API = '/api/service_payroll/application-templates';

async function mockEarlyPayoutSettingsRoutes(page, opts = {}) {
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
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 1, company: 1, enforce_default_template: true }) });
  });

  await page.route(`**${TMPL_API}/**`, async (route) => {
    recordRequestHit(hits.templates, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: 1, name: 'Default Early Payout Form', is_default: true }]) });
  });

  return hits;
}

test.describe('Salary Advance — 05 Early Payout Settings (Gold-Standard Dual-Architecture)', () => {
  test('TC-EPSET-001: Page displays "Early Payout Settings" heading and loads General settings cleanly [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockEarlyPayoutSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Early Payout Settings/i);
    await expect(page.locator('body')).toContainText(/Enforce the default application template/i);
    expect(hits.settings.length).toBeGreaterThan(0);
  });

  test('TC-EPSET-002: Switching to Application Templates tab hits GET /application-templates/ [Checklist Cat 1 & 3]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockEarlyPayoutSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.getByRole('tab', { name: /Application Templates/i }).or(page.getByText(/Application Templates/i)).first().click();
    await expect.poll(() => hits.templates.length).toBeGreaterThan(0);
    await expect(page.locator('body')).toContainText('Default Early Payout Form');
  });

  test('TC-EPSET-003: Hard Reload preserves settings cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEarlyPayoutSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Early Payout Settings/i);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Early Payout Settings/i);
  });

  test('TC-EPSET-004: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupSalaryAdvanceMockRoutes(page);
    await mockEarlyPayoutSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Early Payout Settings/i);
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-EPSET-V3-001: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEarlyPayoutSettingsRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupSalaryAdvanceMockRoutes(page);
    await mockEarlyPayoutSettingsRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-EPSET-V3-002: Loading indicator displays while settings fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEarlyPayoutSettingsRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await assertPageHeading(page, /Early Payout Settings/i);
  });

  test('TC-EPSET-V3-003: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-EPSET-V3-004: Authenticated user with payroll-payment-collection-settings view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedSalaryAdvanceContext(
      browser,
      { 'payroll-payment-collection-settings': { view: false, update: false } },
      (p) => mockEarlyPayoutSettingsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Enforce the default application template');
    } finally {
      await context.close();
    }
  });

  test('TC-EPSET-V3-005: Read-only user (view=true only) sees settings cleanly [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedSalaryAdvanceContext(
      browser,
      { 'payroll-payment-collection-settings': { view: true, create: false, update: false, delete: false } },
      (p) => mockEarlyPayoutSettingsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPageHeading(page, /Early Payout Settings/i);
    } finally {
      await context.close();
    }
  });

  test('TC-EPSET-V3-006: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEarlyPayoutSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Early Payout Settings/i);
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-EPSET-V3-007: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEarlyPayoutSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Early Payout Settings/i);
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-EPSET-V3-008: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEarlyPayoutSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/**`);
  });

  test('TC-EPSET-V3-009: Company selector displays active company context [Checklist Cat 2 & 3]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEarlyPayoutSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/Tanvir Constructions Limited|Company/i);
  });

  test('TC-EPSET-V3-010: General tab renders cleanly without runtime errors [Checklist Cat 2 & 8]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEarlyPayoutSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });
});
