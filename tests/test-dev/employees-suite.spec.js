/**
 * Employees Suite — Comprehensive Enterprise Core E2E + Responsive + Hygiene Spec.
 *
 * Uses a single shared browser context (`test.describe.serial`) so the
 * HttpOnly refresh cookie rotation and `sessionStorage` access token stay synced.
 *
 * Covers the full Employees sidebar menu:
 * 1. Employee List (`/employees/employee-list`) + Employee Profile (`/employees/[employeeId]`) tabs
 * 2. Add Employee (`/employee-onboarding/add-employee`) — 11-step Zod onboarding wizard & step guards
 * 3. Employee Salary Structures (`/employees/employee-salary-structures` + `[id]`)
 * 4. Employee Benefits (`/employees/employee-benefits` + `[id]` + `/employee-allowances` redirect)
 * 5. Employee Deductions (`/employees/employee-deductions` + `[id]`)
 * 6. Working Location Transfer Management (`/employees/employee-working-location-transfer-management` + `[id]`)
 * 7. Working Location Transfer Requests (`/employees/working-location-transfer-requests` + `[id]`)
 * 8. Employee Reports (`/employees/employee-reports`)
 * 9. Strict Hygiene Gate: zero uncaught errors, zero React DOM warnings, zero 5xx failures,
 *    dark mode verification, and zero horizontal overflow on Desktop, Tablet, and Mobile.
 *
 * Note: Employee Hierarchy (`/employees/employee-hierarchy`) also has its dedicated deep
 * E2E suite in `tests/employee-hierarchy.spec.js`.
 */
import { expect, test } from '@playwright/test';

const CRUD_MODULES = [
  {
    key: 'employee-salary-structures',
    route: '/employees/employee-salary-structures',
    hasDetails: true,
    requireCompany: true,
    hasBulkAssign: false,
    apiPrefix: '/api/service_payroll/employee-salary-structures',
  },
  {
    key: 'employee-benefits',
    route: '/employees/employee-benefits',
    hasDetails: true,
    requireCompany: true,
    hasBulkAssign: true,
    apiPrefix: '/api/service_payroll/employee-allowances',
  },
  {
    key: 'employee-deductions',
    route: '/employees/employee-deductions',
    hasDetails: true,
    requireCompany: true,
    hasBulkAssign: true,
    apiPrefix: '/api/service_payroll/employee-deductions',
  },
  {
    key: 'employee-working-location-transfer-management',
    route: '/employees/employee-working-location-transfer-management',
    hasDetails: true,
    requireCompany: true,
    hasBulkAssign: false,
    apiPrefix: '/api/employee/employee/working-location-transfer-management',
  },
  {
    key: 'working-location-transfer-requests',
    route: '/employees/working-location-transfer-requests',
    hasDetails: true,
    requireCompany: false,
    hasBulkAssign: false,
    apiPrefix: '/api/employee/employee/working-location-transfer-request',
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

async function checkResponsiveViewports(page, label) {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.reload({ waitUntil: 'networkidle' });
  await assertNoHorizontalOverflow(page, `${label} tablet`);

  await page.setViewportSize({ width: 375, height: 812 });
  await page.reload({ waitUntil: 'networkidle' });
  await assertNoHorizontalOverflow(page, `${label} mobile`);
}

async function selectCompanyIfPrompted(page) {
  const companyTrigger = page.getByText(/Select Company/i).first();
  if (!(await companyTrigger.isVisible().catch(() => false))) return;
  await companyTrigger.click();
  const opt = page
    .locator('div[style*="z-index: 9999"] button[type="button"], [role="option"], .dropdown-menu.show button')
    .first();
  if (await opt.isVisible().catch(() => false)) {
    await opt.click();
    await page.waitForTimeout(300);
  } else {
    await page.keyboard.press('Escape');
  }
}

async function openMoreActionsDock(page, scopeSelector = '') {
  const prefix = scopeSelector ? `${scopeSelector} ` : '';
  const trigger = page.locator(`${prefix}button.slide-dock-trigger`).first();
  if (await trigger.isVisible().catch(() => false)) {
    const expanded = await trigger.getAttribute('aria-expanded');
    if (expanded !== 'true') {
      await trigger.click();
      await page.waitForTimeout(450);
    }
    return true;
  }
  return false;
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

async function openAndCloseCreateModal(page) {
  const createBtn = page
    .locator('[data-guide$=".filters.create"], [data-guide$=".header.create"]')
    .first()
    .or(page.getByRole('button', { name: /^Create |^Assign /i }).first());

  if (!(await createBtn.isVisible().catch(() => false))) return;
  await createBtn.click();

  const modal = page.locator('.modal.show').first();
  await expect(modal).toBeVisible({ timeout: 8000 });
  await assertNoNestedForms(page, 'Create Modal');

  const submitBtn = modal.locator('[data-guide$=".submit"], button[type="submit"]').first();
  if (await submitBtn.isVisible().catch(() => false)) {
    if (!(await submitBtn.isDisabled().catch(() => false))) {
      await submitBtn.click();
      await page.waitForTimeout(200);
    }
  }

  const cancelBtn = modal.locator('[data-guide$=".cancel"], .btn-close').first();
  await cancelBtn.click();
  await expect(modal).toBeHidden({ timeout: 5000 });
}

async function openFirstRowDetails(page, detailPathPrefix) {
  const firstRow = page.locator('table tbody tr').first();
  if (!(await firstRow.isVisible().catch(() => false))) return false;
  if ((await firstRow.locator('td').count()) <= 1) return false;

  const rowLink = firstRow.locator(`a[href*="${detailPathPrefix}/"]`).first();
  if (await rowLink.isVisible().catch(() => false)) {
    await rowLink.click();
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

test.describe.serial('Employees Suite — Enterprise Core E2E Suite', () => {
  /** @type {import('@playwright/test').BrowserContext} */
  let context;
  /** @type {import('@playwright/test').Page} */
  let page;

  const pageErrors = [];
  const reactWarnings = [];
  const serverErrors = [];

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
      if (res.url().includes('/api/') && res.status() >= 500) {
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

  test('1. Employee Directory list, guide, export modal, and Employee Profile tabs', async () => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/employees/employee-list', { waitUntil: 'networkidle' });
    expect(page.url()).not.toContain('/auth/sign-in');

    await expect(page.locator('[data-guide="employee.list"], table, .card').first()).toBeVisible({
      timeout: 15000,
    });
    await selectCompanyIfPrompted(page);
    await assertNoNestedForms(page, 'employee-list');
    await assertNoHorizontalOverflow(page, 'employee-list desktop');
    await openAndCloseGuide(page);

    // Open More Actions -> Export Report modal
    await openMoreActionsDock(page, '[data-guide="employee.filters.more"]');
    const exportBtn = page.locator('[data-guide="employee.export-button"]').first();
    if (await exportBtn.isVisible().catch(() => false)) {
      await exportBtn.click();
      const modal = page.locator('.modal.show').first();
      await expect(modal).toBeVisible({ timeout: 8000 });
      await modal.locator('[data-guide="employee.export.cancel"], .btn-close').first().click();
      await expect(modal).toBeHidden({ timeout: 5000 });
    }

    // Navigate into first employee profile and switch tabs
    const opened = await openFirstRowDetails(page, '/employees');
    if (opened) {
      await page.waitForURL((url) => url.pathname !== '/employees/employee-list', {
        timeout: 15000,
      });
      await page.waitForLoadState('networkidle');
      await expect(page.locator('[data-guide="employee/detail.tabs"]')).toBeVisible({
        timeout: 15000,
      });
      await assertNoNestedForms(page, 'employee/detail');
      await assertNoHorizontalOverflow(page, 'employee/detail desktop');

      const switchBtn = page
        .locator('[data-guide="employee/detail.switch-section"] button')
        .first();
      for (const [labelRegex, anchorKey] of [
        [/Contact/i, 'contact'],
        [/Compliance & Health/i, 'compliance_health'],
        [/Nationality/i, 'nationality'],
        [/Salary Structure/i, 'salary'],
      ]) {
        if (await switchBtn.isVisible().catch(() => false)) {
          await switchBtn.click();
          const opt = page.locator('.dropdown-menu.show').getByText(labelRegex).first();
          if (await opt.isVisible().catch(() => false)) {
            await opt.click();
            await expect(page.locator(`[data-guide="employee/detail.tab.${anchorKey}"]`)).toBeVisible({
              timeout: 15000,
            });
            await expect(
              page.locator(`[data-guide="employee/detail.tab.${anchorKey}"]`).getByText(/Failed to load/i)
            ).toHaveCount(0);
          } else {
            await page.keyboard.press('Escape');
          }
        }
      }

      await checkDarkModeTheme(page, 'employee/detail');
    }

    // Responsive check on employee-list
    await page.goto('/employees/employee-list', { waitUntil: 'networkidle' });
    await checkDarkModeTheme(page, 'employee-list');
    await checkResponsiveViewports(page, 'employee-list');
  });

  test('2. Add Employee 11-step Zod onboarding wizard & validation gates', async () => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/employee-onboarding/add-employee', { waitUntil: 'networkidle' });
    expect(page.url()).not.toContain('/auth/sign-in');

    await expect(page.locator('[data-guide="add-employee.progress"]')).toBeVisible({
      timeout: 15000,
    });
    await assertNoNestedForms(page, 'add-employee');
    await assertNoHorizontalOverflow(page, 'add-employee desktop');

    // Create button remains disabled while required steps are incomplete
    const createBtn = page.locator('[data-guide="add-employee.footer.create"]').first();
    if (await createBtn.isVisible().catch(() => false)) {
      await expect(createBtn).toBeDisabled();
    }

    // Clicking Next Step on incomplete Basic step stays on step 1 and shows validation error
    const nextBtn = page.locator('[data-guide="add-employee.footer.next"]').first();
    await nextBtn.click();
    await expect(page.getByRole('heading', { name: 'Basic Info' })).toBeVisible({ timeout: 5000 });
    await expect(
      page.locator('.invalid-feedback:visible, .text-danger:visible').first()
    ).toBeVisible({ timeout: 5000 });

    await openAndCloseGuide(page);
    await checkDarkModeTheme(page, 'add-employee');
    await checkResponsiveViewports(page, 'add-employee');
  });

  test('3. Legacy /employees/employee-allowances redirects cleanly to /employees/employee-benefits', async () => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/employees/employee-allowances', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/employees\/employee-benefits/);
  });

  for (const mod of CRUD_MODULES) {
    test(`4.${mod.key} — list, guide, create modal Zod check, details, dark mode & responsive`, async () => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.goto(mod.route, { waitUntil: 'networkidle' });
      expect(page.url()).not.toContain('/auth/sign-in');

      await expect(page.locator('table, .card').first()).toBeVisible({ timeout: 15000 });
      if (mod.requireCompany) {
        await selectCompanyIfPrompted(page);
      }

      await assertNoNestedForms(page, `${mod.key} list`);
      await assertNoHorizontalOverflow(page, `${mod.key} list desktop`);
      await openAndCloseGuide(page);
      await openAndCloseCreateModal(page);

      if (mod.hasBulkAssign) {
        await openMoreActionsDock(page);
        const bulkBtn = page.getByRole('button', { name: /Bulk Assign/i }).first();
        if (await bulkBtn.isVisible().catch(() => false)) {
          if (!(await bulkBtn.isDisabled().catch(() => false))) {
            await bulkBtn.click();
            const modal = page.locator('.modal.show').first();
            await expect(modal).toBeVisible({ timeout: 8000 });
            await modal.locator('.btn-close, button:has-text("Cancel")').first().click();
            await expect(modal).toBeHidden({ timeout: 5000 });
          }
        }
      }

      if (mod.hasDetails) {
        const opened = await openFirstRowDetails(page, mod.route);
        if (opened) {
          await page
            .waitForURL((url) => url.pathname.startsWith(`${mod.route}/`), { timeout: 15000 })
            .catch(() => {});
          await page.waitForLoadState('networkidle');
          if (!page.url().endsWith(mod.route)) {
            await expect(page.locator('.card').first()).toBeVisible({ timeout: 15000 });
            await assertNoNestedForms(page, `${mod.key} details`);
            await assertNoHorizontalOverflow(page, `${mod.key} details desktop`);
            await checkDarkModeTheme(page, `${mod.key} details`);
          }
        }
      }

      await page.goto(mod.route, { waitUntil: 'networkidle' });
      await checkDarkModeTheme(page, `${mod.key} list`);
      await checkResponsiveViewports(page, mod.key);
    });
  }

  test('5. Employee Hierarchy — org chart, reporting lines, analytics, modals, dark mode & responsive', async () => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/employees/employee-hierarchy', { waitUntil: 'networkidle' });
    expect(page.url()).not.toContain('/auth/sign-in');

    await selectCompanyIfPrompted(page);
    await expect(page.getByRole('button', { name: /Org Chart/i })).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('button', { name: /Reporting Lines/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Analytics & Integrity/i })).toBeVisible();
    await assertNoNestedForms(page, 'employee-hierarchy org chart');
    await assertNoHorizontalOverflow(page, 'employee-hierarchy desktop');

    // Org Chart renders nodes and supports Horizontal/Vertical toggle
    await expect(page.locator('.orgchart-node').first()).toBeVisible({ timeout: 15000 });
    const horizontalBtn = page.getByRole('button', { name: 'Horizontal' }).first();
    if (await horizontalBtn.isVisible().catch(() => false)) {
      await horizontalBtn.click();
      await expect(page.getByRole('button', { name: 'Vertical' }).first()).toBeVisible();
    }

    // Create Reporting Line modal opens with Zod validation & closes cleanly
    const addLineBtn = page.getByRole('button', { name: /Add Reporting Line/i }).first();
    if (await addLineBtn.isVisible().catch(() => false)) {
      await addLineBtn.click();
      const modal = page.locator('.modal.show').first();
      await expect(modal).toBeVisible({ timeout: 8000 });
      await assertNoNestedForms(page, 'Add Reporting Line Modal');
      const submitBtn = modal.locator('button[type="submit"], button:has-text("Create")').first();
      if (await submitBtn.isVisible().catch(() => false)) {
        await submitBtn.click();
        await page.waitForTimeout(200);
      }
      await modal.locator('.btn-close, button:has-text("Cancel")').first().click();
      await expect(modal).toBeHidden({ timeout: 5000 });
    }

    // Reporting Lines tab table + row edit modal
    await page.getByRole('button', { name: /Reporting Lines/i }).first().click();
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });
    const actionsBtn = page.locator('table tbody tr button[title="Actions"]').first();
    if (await actionsBtn.isVisible().catch(() => false)) {
      await actionsBtn.click();
      const editBtn = page.getByRole('button', { name: 'Edit', exact: true }).first();
      if (await editBtn.isVisible().catch(() => false)) {
        await editBtn.click();
        const modal = page.locator('.modal.show').first();
        await expect(modal).toBeVisible({ timeout: 8000 });
        await assertNoNestedForms(page, 'Edit Reporting Line Modal');
        await modal.locator('.btn-close, button:has-text("Cancel")').first().click();
        await expect(modal).toBeHidden({ timeout: 5000 });
      }
    }

    // Analytics & Integrity tab
    await page.getByRole('button', { name: /Analytics & Integrity/i }).first().click();
    await expect(page.getByText('Structure Integrity')).toBeVisible({ timeout: 15000 });

    await openAndCloseGuide(page);
    await checkDarkModeTheme(page, 'employee-hierarchy');
    await checkResponsiveViewports(page, 'employee-hierarchy');
  });

  test('6. Employee Reports hub renders cleanly across viewports', async () => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/employees/employee-reports', { waitUntil: 'networkidle' });
    expect(page.url()).not.toContain('/auth/sign-in');

    await expect(page.locator('.card').first()).toBeVisible({ timeout: 15000 });
    await assertNoHorizontalOverflow(page, 'employee-reports desktop');
    await checkDarkModeTheme(page, 'employee-reports');
    await checkResponsiveViewports(page, 'employee-reports');
  });

  test('7. Strict hygiene gate — zero uncaught page errors, React DOM warnings, or 5xx API failures', async () => {
    expect(pageErrors, `Page errors:\n${pageErrors.join('\n')}`).toEqual([]);
    expect(reactWarnings, `React warnings:\n${reactWarnings.join('\n')}`).toEqual([]);
    expect(serverErrors, `5xx API errors:\n${serverErrors.join('\n')}`).toEqual([]);
  });
});
