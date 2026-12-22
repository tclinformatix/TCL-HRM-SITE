/**
 * Core HR, Dashboards, & Company Group Details — Enterprise Core E2E + Hygiene Spec.
 *
 * Uses a single shared browser context (`test.describe.serial`) so refresh cookie
 * rotation and `sessionStorage` access token stay synced. Read-only by design.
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

async function checkRouteOrRbacGuard(page, route, expectedHeadingRegex, label) {
  await page.goto(route, { waitUntil: 'networkidle' });
  await expect(page).not.toHaveURL(/\/auth\/sign-in/i);

  const accessDenied = page.getByText(/Access Denied|You don't have permission/i).first();
  if (await accessDenied.isVisible().catch(() => false)) {
    await expect(accessDenied).toBeVisible();
    await assertNoHorizontalOverflow(page, `${label} RBAC Guard`);
    return false;
  }

  await expect(page.getByText(expectedHeadingRegex).filter({ visible: true }).first()).toBeVisible({ timeout: 10000 });
  await assertNoNestedForms(page, label);
  await assertNoHorizontalOverflow(page, label);
  return true;
}

test.describe.serial('Remaining HRM Modules — Core HR, Dashboards & Company Group E2E', () => {
  /** @type {import('@playwright/test').BrowserContext} */
  let context;
  /** @type {import('@playwright/test').Page} */
  let page;

  const pageErrors = [];
  const reactWarnings = [];
  const serverErrors = [];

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
    const cookies = await context?.cookies().catch(() => []);
    if (page && !page.url().includes('/auth/') && cookies?.some((c) => c.name === 'hrm_refresh')) {
      await context?.storageState({ path: '.auth/user.json' }).catch(() => {});
    }
    await context?.close();
  });

  test('1. Core HR Generate Documents — template grid, existing & new-employee Zod modal', async () => {
    const granted = await checkRouteOrRbacGuard(
      page,
      '/core-hr/generate-documents',
      /All Document Templates|Document Templates/i,
      'Generate Documents'
    );
    if (!granted) return;

    const firstTemplateCard = page.locator('button.hover-card').first();
    if (await firstTemplateCard.isVisible().catch(() => false)) {
      await firstTemplateCard.click();

      const modal = page.locator('.modal.show').first();
      await expect(modal).toBeVisible({ timeout: 8000 });
      await assertNoNestedForms(page, 'Generate Document Modal Step 1');

      // Step 2a: Existing Employees view
      const existingBtn = modal.getByRole('button', { name: /Existing Employees/i }).first();
      await expect(existingBtn).toBeVisible();
      await existingBtn.click();
      await expect(modal.getByText(/Select Employees/i)).toBeVisible({ timeout: 8000 });

      // Back -> Step 2b: New Employee RHF + Zod validation
      await modal.getByRole('button', { name: /Back/i }).first().click();
      const newEmpBtn = modal.getByRole('button', { name: /New Employee/i }).first();
      await expect(newEmpBtn).toBeVisible();
      await newEmpBtn.click();
      await assertNoNestedForms(page, 'Generate Document Modal New Employee Form');

      // Trigger Zod validation on empty form (must stay open and produce 0 ZodError pageerrors)
      const submitBtn = modal.getByRole('button', { name: /Create & Generate/i }).first();
      await expect(submitBtn).toBeVisible();
      await submitBtn.click();
      await page.waitForTimeout(250);
      await expect(modal).toBeVisible();

      // Close modal cleanly
      await modal.getByRole('button', { name: /Cancel/i }).first().click();
      await expect(modal).toBeHidden({ timeout: 5000 });
      await expect(page.locator('.modal-backdrop')).toHaveCount(0, { timeout: 5000 });
    }
  });

  test('2. Dashboards — Employee Workspace, HR, Payroll, Approval Reports, and Finance', async () => {
    const routes = [
      { path: '/dashboards/analytics', heading: /Employee Workspace|Workspace/i, label: 'Employee Workspace' },
      { path: '/dashboards/hr-analytics', heading: /HR Analytics/i, label: 'HR Analytics' },
      { path: '/dashboards/payroll-analytics', heading: /Payroll Analytics/i, label: 'Payroll Analytics' },
      { path: '/dashboards/approval-reports', heading: /Approval Reports/i, label: 'Approval Reports' },
      { path: '/dashboards/finance-analytics', heading: /Finance & Accounting/i, label: 'Finance Analytics' },
    ];

    for (const r of routes) {
      await checkRouteOrRbacGuard(page, r.path, r.heading, r.label);
    }
  });

  test('3. Business & Company — Company Group [id] details uses ModuleGuard cleanly', async () => {
    const granted = await checkRouteOrRbacGuard(
      page,
      '/business-company/company-group',
      /Company Group/i,
      'Company Group List'
    );
    if (!granted) return;

    const firstRow = page.locator('table tbody tr').first();
    if ((await firstRow.locator('td').count()) > 1) {
      const link = firstRow.locator('a[href*="/business-company/company-group/"]').first();
      if (await link.isVisible().catch(() => false)) {
        await link.click();
      } else {
        await firstRow.locator('td').nth(1).click();
      }
      await page.waitForURL(/\/business-company\/company-group\/\d+/, { timeout: 10000 });
      await page.waitForLoadState('networkidle');
      await expect(page.getByText(/Company Group Overview/i)).toBeVisible({ timeout: 10000 });
      await assertNoHorizontalOverflow(page, 'Company Group Details');
    }
  });

  test('4. Dark mode & responsive checks on Core HR and Dashboards', async () => {
    for (const route of ['/core-hr/generate-documents', '/dashboards/analytics']) {
      await page.goto(route, { waitUntil: 'networkidle' });
      await expect(page).not.toHaveURL(/\/auth\/sign-in/i);
      await checkDarkModeTheme(page, route);

      await page.setViewportSize({ width: 768, height: 1024 });
      await page.reload({ waitUntil: 'networkidle' });
      await assertNoHorizontalOverflow(page, `${route} tablet`);

      await page.setViewportSize({ width: 375, height: 812 });
      await page.reload({ waitUntil: 'networkidle' });
      await assertNoHorizontalOverflow(page, `${route} mobile`);

      await page.setViewportSize({ width: 1440, height: 900 });
    }
  });

  test('5. Strict Hygiene Gate — zero uncaught errors, React warnings, or 5xx API failures', async () => {
    expect(pageErrors, `Uncaught page errors:\n${pageErrors.join('\n')}`).toEqual([]);
    expect(reactWarnings, `React warnings:\n${reactWarnings.join('\n')}`).toEqual([]);
    expect(serverErrors, `5xx API failures:\n${serverErrors.join('\n')}`).toEqual([]);
  });
});
