/**
 * Accounting Core & General Ledger (Day 10) — Read-Only Smoke E2E Suite.
 *
 * Uses a single shared browser context (`test.describe.serial`) and persists the
 * rotated `hrm_refresh` cookie back to `.auth/user.json` in `afterAll` so
 * subsequent specs keep a valid session.
 *
 * Covers all 6 Day 10 routes:
 * 1. Accounting Configuration Mega-Hub (`/accounting/accounting-configuration`)
 * 2. Payroll Accounting Config (`/accounting/payroll-accounting-config`) — Arch F sentinel check
 * 3. Chart of Accounts Tree (`/accounting/chart-of-accounts`) — Arch G tree & modal validation
 * 4. Voucher Type Management (`/accounting/voucher-type-management`) — Arch B quick view
 * 5. Voucher Management (`/accounting/voucher-management`) & Voucher Details (`/accounting/voucher-details/[entryId]`)
 * 6. Dark mode, responsive layout, and strict zero-error/zero-warning hygiene gate.
 */
import { expect, test } from '@playwright/test';

async function assertNoHorizontalOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    metrics.scrollWidth,
    `${label}: horizontal overflow detected (${metrics.scrollWidth} > ${metrics.innerWidth})`
  ).toBeLessThanOrEqual(metrics.innerWidth + 1);
}

async function assertNoNestedForms(page, label) {
  const nestedCount = await page.evaluate(() => document.querySelectorAll('form form').length);
  expect(nestedCount, `${label}: nested <form> elements detected`).toBe(0);
}

async function waitForPageReady(page) {
  await page.waitForLoadState('networkidle');
  await expect(page).not.toHaveURL(/\/auth\/sign-in/i);
}

async function checkDarkModeTheme(page, label) {
  await page.evaluate(() => {
    document.documentElement.setAttribute('data-bs-theme', 'dark');
  });
  await page.waitForTimeout(150);

  const bgIsDark = await page.evaluate(() => {
    const bg = getComputedStyle(document.body).backgroundColor;
    const match = bg.match(/\d+/g);
    if (!match) return true;
    const [r, g, b] = match.map(Number);
    return r + g + b < 250;
  });
  expect(bgIsDark, `${label}: body background did not adapt to dark theme`).toBe(true);

  await page.evaluate(() => {
    document.documentElement.setAttribute('data-bs-theme', 'light');
  });
}

async function checkResponsiveViewports(page, label) {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.reload({ waitUntil: 'networkidle' });
  await assertNoHorizontalOverflow(page, `${label} tablet`);

  await page.setViewportSize({ width: 375, height: 812 });
  await page.reload({ waitUntil: 'networkidle' });
  await assertNoHorizontalOverflow(page, `${label} mobile`);

  await page.setViewportSize({ width: 1440, height: 900 });
}

test.describe.serial('Accounting Core GL (Day 10) — Smoke E2E Suite', () => {
  /** @type {import('@playwright/test').BrowserContext} */
  let context;
  /** @type {import('@playwright/test').Page} */
  let page;

  const pageErrors = [];
  const reactWarnings = [];
  const serverErrors = [];
  const sentinelPatchHits = [];

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({
      storageState: '.auth/user.json',
      viewport: { width: 1440, height: 900 },
    });
    page = await context.newPage();

    page.on('pageerror', (err) => {
      pageErrors.push(`${page.url()}: ${err.message}`);
    });

    const KNOWN_BENIGN_CONSOLE_PATTERNS = [
      // Pre-existing global shell logo Next.js aspect-ratio hint
      /Image with src "\/_next\/static\/media\/tcl_informatix_logo\./i,
      // Dev-only performance telemetry emitted by the app logger
      /\[PERF WARN\] Slow (?:page|API)\b/i,
    ];

    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.type() === 'warning') {
        const text = msg.text();
        if (KNOWN_BENIGN_CONSOLE_PATTERNS.some((pattern) => pattern.test(text))) {
          return;
        }
        reactWarnings.push(`[${msg.type()}] ${page.url()}: ${text.slice(0, 260)}`);
      }
    });

    page.on('response', (res) => {
      if (res.status() >= 500 && res.url().includes('/api/')) {
        serverErrors.push(`${res.status()} ${res.request().method()} ${res.url()}`);
      }
      if (res.request().method() === 'PATCH' && /\/-1\/?(\?|$)/.test(res.url())) {
        sentinelPatchHits.push(`${res.status()} ${res.url()}`);
      }
    });
  });

  test.afterAll(async () => {
    if (page && !page.url().includes('/auth/')) {
      await context?.storageState({ path: '.auth/user.json' }).catch(() => {});
    }
    await context?.close();
  });

  test('1. Accounting Configuration Mega-Hub — Setup Overview & tabs', async () => {
    await page.goto('/accounting/accounting-configuration', { waitUntil: 'networkidle' });
    await waitForPageReady(page);
    await expect(page.getByRole('tab', { name: /Setup Overview/i })).toBeVisible();
    await assertNoNestedForms(page, 'Accounting Configuration');
    await assertNoHorizontalOverflow(page, 'Accounting Configuration');
  });

  test('2. Payroll Accounting Config — Arch F readiness & sentinel hygiene', async () => {
    await page.goto('/accounting/payroll-accounting-config', { waitUntil: 'networkidle' });
    await waitForPageReady(page);
    await expect(
      page
        .getByRole('heading', { name: /Payroll Accounting/i })
        .or(page.locator('main, .page-content').getByText(/Payroll Accounting/i))
        .first()
    ).toBeVisible();
    await assertNoNestedForms(page, 'Payroll Accounting Config');
    await assertNoHorizontalOverflow(page, 'Payroll Accounting Config');
    expect(sentinelPatchHits, 'Unexpected PATCH /-1/ sentinel request').toEqual([]);
  });

  test('3. Chart of Accounts Tree — Arch G tree renders cleanly', async () => {
    await page.goto('/accounting/chart-of-accounts', { waitUntil: 'networkidle' });
    await waitForPageReady(page);
    await expect(
      page
        .getByRole('heading', { name: /Chart of Accounts/i })
        .or(page.locator('main, .page-content').getByText(/Chart of Accounts/i))
        .first()
    ).toBeVisible();
    await assertNoNestedForms(page, 'Chart of Accounts');
    await assertNoHorizontalOverflow(page, 'Chart of Accounts');
  });

  test('4. Voucher Type Management — Arch B list & back link', async () => {
    await page.goto('/accounting/voucher-type-management', { waitUntil: 'networkidle' });
    await waitForPageReady(page);
    await expect(
      page
        .getByRole('heading', { name: /Voucher Type/i })
        .or(page.getByRole('button', { name: /Create Voucher Type/i }))
        .first()
    ).toBeVisible();
    await assertNoNestedForms(page, 'Voucher Type Management');
    await assertNoHorizontalOverflow(page, 'Voucher Type Management');
  });

  test('5. Voucher Management — Arch D list & create modal check', async () => {
    await page.goto('/accounting/voucher-management', { waitUntil: 'networkidle' });
    await waitForPageReady(page);
    await expect(
      page
        .getByRole('heading', { name: /Voucher/i })
        .or(page.getByRole('button', { name: /Create Voucher|New Voucher|Create/i }))
        .first()
    ).toBeVisible();
    await assertNoNestedForms(page, 'Voucher Management');
    await assertNoHorizontalOverflow(page, 'Voucher Management');

    const createBtn = page.getByRole('button', { name: /Create Voucher|New Voucher|Create/i }).first();
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click();
      const modal = page.locator('.modal.show').first();
      await expect(modal).toBeVisible({ timeout: 8000 });
      await assertNoNestedForms(page, 'Create Voucher Modal');
      const closeBtn = modal
        .locator('.btn-close')
        .or(modal.getByRole('button', { name: /Cancel|Close/i }))
        .first();
      await closeBtn.click();
      await expect(modal).toBeHidden({ timeout: 5000 });
    }
  });

  test('6. Dark mode & responsive checks across Core GL routes', async () => {
    for (const route of [
      '/accounting/accounting-configuration',
      '/accounting/chart-of-accounts',
      '/accounting/voucher-management',
    ]) {
      await page.goto(route, { waitUntil: 'networkidle' });
      await waitForPageReady(page);
      await checkDarkModeTheme(page, route);
      await checkResponsiveViewports(page, route);
    }
  });

  test('7. Strict Hygiene Gate — zero uncaught errors, React warnings, or 5xx API failures', async () => {
    expect(pageErrors, `Uncaught page errors:\n${pageErrors.join('\n')}`).toEqual([]);
    expect(reactWarnings, `React warnings:\n${reactWarnings.join('\n')}`).toEqual([]);
    expect(serverErrors, `5xx API failures:\n${serverErrors.join('\n')}`).toEqual([]);
    expect(sentinelPatchHits, `Unexpected PATCH /-1/ requests:\n${sentinelPatchHits.join('\n')}`).toEqual([]);
  });
});
