/**
 * Business & Company Modules — comprehensive E2E + Responsive + Dark-Mode + Hygiene spec.
 *
 * Uses a single shared browser context (`test.describe.serial`) so HttpOnly
 * refresh-cookie rotation and `sessionStorage` access tokens stay in sync.
 *
 * Covers all 9 Business & Company sidebar modules:
 * 1. Industry (`/business-company/industry`)
 * 2. Company Group (`/business-company/company-group` + `[id]`)
 * 3. Company (`/business-company/company` + `[id]`)
 * 4. Company Location (`/business-company/company-location` + `[id]`)
 * 5. Company Department Type (`/business-company/company-department-type`)
 * 6. Company Department (`/business-company/company-department` + `[id]`)
 * 7. Designation (`/business-company/designation` + `[id]`)
 * 8. Employee ID Settings (`/business-company/employee-id-settings` + `[id]`)
 * 9. Company Relationship (`/business-company/company-relationship` + `[id]`, table + hierarchy view)
 * 10. Strict Hygiene Gate: zero uncaught page errors, zero React DOM/nesting warnings,
 *     zero unexpected 4xx/5xx API responses, dark mode surface check, and zero horizontal
 *     overflow across Desktop (1920x1080), Tablet (768x1024), and Mobile (375x812).
 */
import { expect, test } from '@playwright/test';

const MODULES = [
  {
    key: 'industry',
    route: '/business-company/industry',
    heading: /Industry/i,
    hasDetails: false,
    apiPrefix: '/api/business_company/industry',
  },
  {
    key: 'company-group',
    route: '/business-company/company-group',
    heading: /Company Group/i,
    hasDetails: true,
    apiPrefix: '/api/business_company/company-group',
  },
  {
    key: 'company',
    route: '/business-company/company',
    heading: /Company Management/i,
    hasDetails: true,
    apiPrefix: '/api/business_company/company',
  },
  {
    key: 'company-location',
    route: '/business-company/company-location',
    heading: /Company Locations/i,
    hasDetails: true,
    apiPrefix: '/api/business_company/company-location',
  },
  {
    key: 'company-department-type',
    route: '/business-company/company-department-type',
    heading: /Department Types/i,
    hasDetails: false,
    apiPrefix: '/api/business_company/company-department-type',
  },
  {
    key: 'company-department',
    route: '/business-company/company-department',
    heading: /Company Departments/i,
    hasDetails: true,
    apiPrefix: '/api/business_company/company-department',
  },
  {
    key: 'designation',
    route: '/business-company/designation',
    heading: /Designations/i,
    hasDetails: true,
    apiPrefix: '/api/business_company/company-designation',
  },
  {
    key: 'employee-id-settings',
    route: '/business-company/employee-id-settings',
    heading: /Employee ID Settings/i,
    hasDetails: true,
    apiPrefix: '/api/business_company/company-employee-id-settings',
  },
  {
    key: 'company-relationship',
    route: '/business-company/company-relationship',
    heading: /Company Relationships/i,
    hasDetails: true,
    apiPrefix: '/api/business_company/company-relationship',
  },
];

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

async function openAndCloseGuide(page) {
  const guideBtn = page.getByRole('button', { name: /Guide|Help/i }).first();
  if (await guideBtn.isVisible().catch(() => false)) {
    await guideBtn.click();
    const drawer = page.locator('[role="dialog"], .offcanvas.show').first();
    await expect(drawer).toBeVisible({ timeout: 5000 });
    const closeBtn = drawer.locator('.btn-close').first();
    if (await closeBtn.isVisible().catch(() => false)) {
      await closeBtn.click();
      await expect(drawer).toBeHidden({ timeout: 5000 });
    }
  }
}

async function openAndCloseCreateModal(page, { testEmptySubmit = true } = {}) {
  const createBtn = page
    .locator('[data-guide$=".filters.create"], [data-guide$=".header.create"]')
    .first()
    .or(page.getByRole('button', { name: /^Create /i }).first());
  if (!(await createBtn.isVisible().catch(() => false))) return false;
  await createBtn.click();
  const modal = page.locator('.modal.show').first();
  await expect(modal).toBeVisible({ timeout: 8000 });
  await assertNoNestedForms(page, 'Create Modal');

  // Verify Zod validation prevents empty submit cleanly without crashing (skip modules whose Create defaults are already valid)
  if (testEmptySubmit) {
    const submitBtn = modal.locator('[data-guide$=".submit"]').first();
    if (await submitBtn.isVisible().catch(() => false)) {
      const isDisabled = await submitBtn.isDisabled().catch(() => false);
      if (!isDisabled) {
        await submitBtn.click();
        await page.waitForTimeout(200);
      }
    }
  }

  const cancelBtn = modal.locator('[data-guide$=".cancel"], .btn-close').first();
  await cancelBtn.click();
  await expect(modal).toBeHidden({ timeout: 5000 });
  return true;
}

async function openDetailsFromFirstRow(page, mod) {
  const firstRow = page.locator('table tbody tr').first();
  if (!(await firstRow.isVisible().catch(() => false))) return false;
  if ((await firstRow.locator('td').count()) <= 1) return false;

  const rowLink = firstRow.locator(`a[href*="${mod.route}/"]`).first();
  if (await rowLink.isVisible().catch(() => false)) {
    await rowLink.click();
    return true;
  }

  const viewBtn = firstRow.locator('button[title*="View"]').first();
  if (await viewBtn.isVisible().catch(() => false)) {
    await viewBtn.click();
    return true;
  }

  const actionsBtn = firstRow.getByRole('button', { name: /^Actions$/i }).first();
  if (await actionsBtn.isVisible().catch(() => false)) {
    await actionsBtn.click();
    const viewItem = page
      .locator('.dropdown-menu.show .dropdown-item, .dropdown-menu.show button, .dropdown-menu.show a')
      .filter({ hasText: /View Details|View/i })
      .first();
    if (await viewItem.isVisible().catch(() => false)) {
      await viewItem.click();
      return true;
    }
    await page.keyboard.press('Escape');
  }

  return false;
}

test.describe.serial('Business & Company — Enterprise Core E2E Suite', () => {
  /** @type {import('@playwright/test').BrowserContext} */
  let context;
  /** @type {import('@playwright/test').Page} */
  let page;

  const pageErrors = [];
  const reactWarnings = [];
  const apiErrors = [];

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      storageState: '.auth/user.json',
    });
    page = await context.newPage();

    page.on('pageerror', (err) => {
      pageErrors.push(`${err.message} (${err.name})`);
    });

    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.type() === 'warning') {
        const text = msg.text();
        if (
          text.includes('<form> cannot contain a descendant <form>') ||
          text.includes('does not recognize the `maxDate` prop') ||
          text.includes('does not recognize the `minDate` prop') ||
          text.includes('Hydration failed') ||
          text.includes('Each child in a list should have a unique')
        ) {
          reactWarnings.push(text);
        }
      }
    });

    page.on('response', (res) => {
      if (res.url().includes('/api/business_company/') && res.status() >= 400) {
        apiErrors.push(`${res.status()} ${res.request().method()} ${res.url()}`);
      }
    });
  });

  test.afterAll(async () => {
    const cookies = await context?.cookies().catch(() => []);
    if (page && !page.url().includes('/auth/') && cookies?.some((c) => c.name === 'hrm_refresh')) {
      await context?.storageState({ path: '.auth/user.json' }).catch(() => {});
    }
    await context?.close();
  });

  for (const mod of MODULES) {
    test(`${mod.key} — list, guide, create modal validation, details, dark mode & responsive`, async () => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.goto(mod.route, { waitUntil: 'networkidle' });

      // Ensure authenticated and not bounced to sign-in
      expect(page.url()).not.toContain('/auth/sign-in');

      await expect(page.locator('.page-content, main, [data-guide]').first()).toBeVisible({
        timeout: 15000,
      });
      await expect(page.locator('table, .card').first()).toBeVisible({ timeout: 15000 });
      await assertNoNestedForms(page, `${mod.key} list`);
      await assertNoHorizontalOverflow(page, `${mod.key} list desktop`);

      // Test guide drawer
      await openAndCloseGuide(page);

      // Test create modal open/validation/close
      await openAndCloseCreateModal(page, {
        testEmptySubmit: mod.key !== 'employee-id-settings',
      });

      // Special dual-view check for company-relationship
      if (mod.key === 'company-relationship') {
        const treeBtn = page.locator('[data-guide="company-relationship.view-tree"]').first();
        if (await treeBtn.isVisible().catch(() => false)) {
          await treeBtn.click();
          await expect(page.locator('[data-guide="company-relationship.tree"]')).toBeVisible({
            timeout: 8000,
          });
          await page.locator('[data-guide="company-relationship.view-table"]').first().click();
        }
      }

      // Check details route when records exist
      if (mod.hasDetails) {
        const navigated = await openDetailsFromFirstRow(page, mod);
        if (navigated) {
          await page.waitForLoadState('networkidle');
          if (!page.url().endsWith(mod.route)) {
            await expect(page.locator('.card').first()).toBeVisible({ timeout: 15000 });
            await assertNoNestedForms(page, `${mod.key} details`);
            await assertNoHorizontalOverflow(page, `${mod.key} details desktop`);
            await checkDarkModeTheme(page, `${mod.key} details`);
          }
        }
      }

      // Check dark mode + Tablet + Mobile viewports on list view
      await page.goto(mod.route, { waitUntil: 'networkidle' });
      await checkDarkModeTheme(page, `${mod.key} list`);

      await page.setViewportSize({ width: 768, height: 1024 });
      await page.waitForTimeout(200);
      await assertNoHorizontalOverflow(page, `${mod.key} tablet`);

      await page.setViewportSize({ width: 375, height: 812 });
      await page.waitForTimeout(200);
      await assertNoHorizontalOverflow(page, `${mod.key} mobile`);
    });
  }

  test('Strict hygiene gate — zero page errors, React DOM warnings, or 4xx/5xx API failures', async () => {
    expect(pageErrors, `Page errors:\n${pageErrors.join('\n')}`).toEqual([]);
    expect(reactWarnings, `React warnings:\n${reactWarnings.join('\n')}`).toEqual([]);
    expect(apiErrors, `API 4xx/5xx errors:\n${apiErrors.join('\n')}`).toEqual([]);
  });
});
