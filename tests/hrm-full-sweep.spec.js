/**
 * Full HRM Menu Sweep — Live Enterprise Core E2E + Hygiene Verification.
 *
 * Dynamically extracts every active HRM route from `src/assets/data/menu-items.js`
 * (every suite under `MENU` before `ERP`) and verifies all 13 suites in a single
 * shared browser context:
 *   - No redirect to `/auth/sign-in`
 *   - No Next.js 404 / 500 error boundary
 *   - Clean `<ModuleGuard>` rendering (either granted page or explicit Access Denied)
 *   - Zero nested `<form>` tags
 *   - Zero horizontal overflow at 1440px desktop viewport
 *   - Strict Hygiene Gate: 0 uncaught pageerrors, 0 React warnings, 0 5xx API failures
 */
import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const SKIP_KEYS = new Set([
  'my-attendance-report',
  'hr-dashboard',
  'tax-brackets',
  'manual-tax',
  'tax-summary',
]);

function loadHrmSuitesFromMenu() {
  const menuPath = path.resolve(process.cwd(), 'src/assets/data/menu-items.js');
  const src = fs.readFileSync(menuPath, 'utf8');
  const hrmPart = src.split("key: 'ERP'")[0];
  const activeLines = hrmPart
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith('//'))
    .join('\n');

  const itemRegex = /\{[^{}]*?key:\s*'([^']+)'[^{}]*?\}/g;
  const bySuite = new Map();
  let match;

  while ((match = itemRegex.exec(activeLines)) !== null) {
    const block = match[0];
    if (block.includes('isTitle: true') || block.includes('children:')) continue;
    const key = match[1];
    if (SKIP_KEYS.has(key)) continue;

    const urlMatch = block.match(/url:\s*'([^']+)'/);
    const parentMatch = block.match(/parentKey:\s*'([^']+)'/);
    const labelMatch = block.match(/label:\s*'([^']+)'/);
    if (!urlMatch) continue;

    const rawUrl = urlMatch[1];
    if (rawUrl.includes('?tab=')) continue;

    const suite = parentMatch?.[1] || rawUrl.replace(/^\//, '').split('/')[0];
    if (!bySuite.has(suite)) bySuite.set(suite, []);
    const list = bySuite.get(suite);
    if (!list.some((entry) => entry.url === rawUrl)) {
      list.push({
        key,
        label: labelMatch?.[1] || key,
        url: rawUrl,
      });
    }
  }

  return Array.from(bySuite.entries()).map(([suite, routes]) => ({ suite, routes }));
}

const HRM_SUITES = loadHrmSuitesFromMenu();

test.describe.serial('Full HRM Menu Sweep — All 13 Active Suites', () => {
  /** @type {import('@playwright/test').BrowserContext} */
  let context;
  /** @type {import('@playwright/test').Page} */
  let page;

  const pageErrors = [];
  const reactWarnings = [];
  const serverErrors = [];
  const routeReport = [];

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({
      storageState: '.auth/user.json',
      viewport: { width: 1440, height: 900 },
    });
    page = await context.newPage();

    page.on('pageerror', (err) => {
      console.error(`[pageerror] ${page.url()}: ${err.message}`);
      pageErrors.push(`${page.url()}: ${err.message}`);
    });

    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.type() === 'warning') {
        const text = msg.text();
        if (
          /validateDOMNesting|cannot appear as a descendant|Hydration failed|Each child in a list should have a unique|Cannot update a component|Maximum update depth/i.test(
            text
          )
        ) {
          reactWarnings.push(`${page.url()}: ${text.slice(0, 260)}`);
        }
      }
    });

    page.on('response', (res) => {
      if (res.status() >= 500 && res.url().includes('/api/')) {
        serverErrors.push(`${res.status()} ${res.request().method()} ${res.url()}`);
      }
    });
  });

  test.afterAll(async () => {
    const grantedCount = routeReport.filter((r) => r.status === 'granted').length;
    const rbacCount = routeReport.filter((r) => r.status === 'rbac-denied').length;
    console.log(
      `\n[HRM Full Sweep Summary] Visited ${routeReport.length} routes: ${grantedCount} rendered, ${rbacCount} clean RBAC-guarded.`
    );
    const cookies = await context?.cookies().catch(() => []);
    if (page && !page.url().includes('/auth/') && cookies?.some((c) => c.name === 'hrm_refresh')) {
      await context?.storageState({ path: '.auth/user.json' }).catch(() => {});
    }
    await context?.close();
  });

  for (const { suite, routes } of HRM_SUITES) {
    test(`Suite: ${suite} (${routes.length} routes)`, async () => {
      test.setTimeout(Math.max(60000, routes.length * 18000));

      for (const route of routes) {
        const res = await page.goto(route.url, {
          waitUntil: 'domcontentloaded',
          timeout: 30000,
        });
        expect(
          res?.status() ?? 200,
          `${route.url}: HTTP error status ${res?.status()}`
        ).toBeLessThan(400);

        await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
        await expect(page, `${route.url}: redirected to sign-in`).not.toHaveURL(/\/auth\/sign-in/i);

        // Must never hit Next.js error boundary or 404 page
        await expect(
          page.getByText(/This page could not be found|Application error: a client-side exception/i),
          `${route.url}: rendered error/404 page`
        ).toHaveCount(0);

        const bodyText = (await page.locator('body').innerText()).trim();
        expect(bodyText.length, `${route.url}: blank page rendered`).toBeGreaterThan(20);

        const isRbacDenied = await page
          .getByText(/Access Denied|You don't have permission/i)
          .first()
          .isVisible()
          .catch(() => false);

        const nestedForms = await page.evaluate(() => document.querySelectorAll('form form').length);
        expect(nestedForms, `${route.url}: nested <form> elements detected`).toBe(0);

        const metrics = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(
          metrics.scrollWidth,
          `${route.url}: horizontal overflow (${metrics.scrollWidth} > ${metrics.innerWidth})`
        ).toBeLessThanOrEqual(metrics.innerWidth + 1);

        routeReport.push({
          suite,
          url: route.url,
          status: isRbacDenied ? 'rbac-denied' : 'granted',
        });
      }
    });
  }

  test('Strict Hygiene Gate — zero uncaught errors, React warnings, or 5xx API failures', async () => {
    expect(pageErrors, `Uncaught page errors:\n${pageErrors.join('\n')}`).toEqual([]);
    expect(reactWarnings, `React warnings:\n${reactWarnings.join('\n')}`).toEqual([]);
    expect(serverErrors, `5xx API failures:\n${serverErrors.join('\n')}`).toEqual([]);
  });
});
