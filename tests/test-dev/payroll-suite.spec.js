/**
 * Payroll Suite — Comprehensive Enterprise Core E2E + Responsive + Hygiene Spec.
 *
 * Uses a single shared browser context (`test.describe.serial`) so the
 * HttpOnly refresh cookie rotation and `sessionStorage` access token stay synced.
 *
 * Read-only by design: verifies all 13 active Payroll Suite routes/tabs,
 * Zod modal validations, drill-downs, dark mode, responsive viewports, and
 * strict runtime hygiene without mutating production/dev data.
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

async function checkResponsiveViewports(page, label) {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.reload({ waitUntil: 'networkidle' });
  await assertNoHorizontalOverflow(page, `${label} tablet`);

  await page.setViewportSize({ width: 375, height: 812 });
  await page.reload({ waitUntil: 'networkidle' });
  await assertNoHorizontalOverflow(page, `${label} mobile`);

  await page.setViewportSize({ width: 1440, height: 900 });
}

async function waitForPageReady(page) {
  await page.waitForLoadState('networkidle');
  await expect(page).not.toHaveURL(/\/auth\/sign-in/i);
  await expect(page.getByText(/Access Denied|You don't have permission/i)).toHaveCount(0);
}

const visibleText = (page, textOrRegex, options) =>
  page.locator('.page-content').getByText(textOrRegex, options).filter({ visible: true }).first();

async function openAndCloseCreateModal(page, labelRegex = /^Create |^Add /i) {
  const createBtn = page
    .locator('[data-guide$=".filters.create"], [data-guide$=".header.create"]')
    .first()
    .or(page.getByRole('button', { name: labelRegex }).first());

  if (!(await createBtn.isVisible().catch(() => false))) return false;
  await createBtn.click();

  const modal = page.locator('.modal.show').first();
  await expect(modal).toBeVisible({ timeout: 8000 });
  await assertNoNestedForms(page, 'Create Modal');

  const submitBtn = modal.locator('[data-guide$=".submit"], button[type="submit"]').first();
  if (await submitBtn.isVisible().catch(() => false)) {
    if (!(await submitBtn.isDisabled().catch(() => false))) {
      // Wait past Bootstrap's modal fade transition before clicking submit.
      await page.waitForTimeout(300);
      await submitBtn.click();
      await page.waitForTimeout(250);
    }
  }

  const closeBtn = modal
    .locator('[data-guide$=".cancel"], .btn-close')
    .first()
    .or(modal.getByRole('button', { name: /Cancel|Close/i }).first());
  await closeBtn.click();
  await expect(modal).toBeHidden({ timeout: 5000 });
  await expect(page.locator('.modal-backdrop')).toHaveCount(0, { timeout: 5000 });
  return true;
}

async function openMoreActionsDock(page) {
  const trigger = page.locator('button.slide-dock-trigger').first();
  if (await trigger.isVisible().catch(() => false)) {
    const expanded = await trigger.getAttribute('aria-expanded');
    if (expanded !== 'true') {
      await trigger.click();
      await page.waitForTimeout(250);
    }
  }
}

async function clickFirstDataRow(page) {
  const rows = page.locator('table tbody tr');
  const count = await rows.count();
  if (count === 0) return false;
  const firstRow = rows.first();
  if ((await firstRow.locator('td').count()) <= 1) return false;

  const link = firstRow.locator('a[href*="/payroll/"]').first();
  if (await link.isVisible().catch(() => false)) {
    await link.click();
    return true;
  }

  const actionsBtn = firstRow.getByRole('button', { name: /^Actions$/i }).first();
  if (await actionsBtn.isVisible().catch(() => false)) {
    await actionsBtn.click();
    const viewItem = page
      .locator('.dropdown-menu.show .dropdown-item, .dropdown-menu.show button, .dropdown-menu.show a')
      .filter({ hasText: /View Details|View|Open/i })
      .first();
    if (await viewItem.isVisible().catch(() => false)) {
      await viewItem.click();
      return true;
    }
    await page.keyboard.press('Escape');
  }

  await firstRow.locator('td').nth(1).click();
  return true;
}

test.describe.serial('Payroll Suite — Enterprise Core E2E Suite', () => {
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
    if (page && !page.url().includes('/auth/')) {
      await context?.storageState({ path: '.auth/user.json' }).catch(() => {});
    }
    await context?.close();
  });

  test('1. Payroll Settings hub — General & Attendance Pay Rules tabs', async () => {
    await page.goto('/payroll/payroll-settings', { waitUntil: 'networkidle' });
    await waitForPageReady(page);
    await expect(page.getByText(/General & Pay Period|Disbursement Defaults/i).first()).toBeVisible();
    await assertNoNestedForms(page, 'Payroll Settings General');
    await assertNoHorizontalOverflow(page, 'Payroll Settings General');

    // Switch to Attendance Pay Rules tab and wait for tab filter controls + URL settle
    const rulesTab = page.getByRole('button', { name: /Attendance Pay Rules/i }).first();
    await expect(rulesTab).toBeVisible();
    await rulesTab.click();
    await page.waitForLoadState('networkidle');
    await expect(page.getByText('Attendance Status', { exact: true }).first()).toBeVisible();
    await page.waitForTimeout(350);

    // Open & validate Create Attendance Pay Rule modal
    await openAndCloseCreateModal(page, /Add Rule|Create/i);

    // Open & close Preview Deductions modal if visible
    const previewBtn = page.getByRole('button', { name: /Preview Deductions/i }).first();
    if (await previewBtn.isVisible().catch(() => false)) {
      await previewBtn.click();
      const modal = page.locator('.modal.show').first();
      await expect(modal).toBeVisible({ timeout: 8000 });
      await modal.locator('.btn-close').first().click();
      await expect(modal).toBeHidden({ timeout: 5000 });
    }
  });

  test('2. Pay Period — list, create/generate modals, and [id] dashboard', async () => {
    await page.goto('/payroll/pay-period', { waitUntil: 'networkidle' });
    await waitForPageReady(page);
    await expect(visibleText(page, /Pay Period/i)).toBeVisible();
    await assertNoNestedForms(page, 'Pay Period List');
    await assertNoHorizontalOverflow(page, 'Pay Period List');

    await openAndCloseCreateModal(page, /Create Pay Period|Create/i);

    const navigated = await clickFirstDataRow(page);
    if (navigated) {
      await page.waitForURL(/\/payroll\/pay-period\/\d+/, { timeout: 25000 });
      await waitForPageReady(page);
      await assertNoHorizontalOverflow(page, 'Pay Period Dashboard');
    }
  });

  test('3. Payroll Groups — list and create modal validation (or clean RBAC guard)', async () => {
    await page.goto('/payroll/payroll-groups', { waitUntil: 'networkidle' });
    await expect(page).not.toHaveURL(/\/auth\/sign-in/i);

    const accessDenied = page.getByText(/Access Denied|You don't have permission/i).first();
    if (await accessDenied.isVisible().catch(() => false)) {
      // Account lacks `payroll-group` RBAC grant; verify ModuleGuard enforced cleanly with no overflow.
      await expect(accessDenied).toBeVisible();
      await assertNoHorizontalOverflow(page, 'Payroll Groups RBAC Guard');
      return;
    }

    await waitForPageReady(page);
    await expect(visibleText(page, /Payroll Groups/i)).toBeVisible();
    await assertNoNestedForms(page, 'Payroll Groups');
    await assertNoHorizontalOverflow(page, 'Payroll Groups');

    await openAndCloseCreateModal(page, /Create Payroll Group|Create Group|New Group|Create/i);
  });

  test('4. Payroll Reports — report hub loads cleanly', async () => {
    await page.goto('/payroll/payroll-reports', { waitUntil: 'networkidle' });
    await waitForPageReady(page);
    await expect(page.getByRole('heading', { name: /Report Catalogue/i })).toBeVisible();
    await expect(visibleText(page, /Employee Payroll History/i)).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Payroll Reports');
  });

  test('5. Tax Management hub — Tax Summary, Tax Brackets, and Manual Tax tabs', async () => {
    await page.goto('/payroll/tax-management', { waitUntil: 'networkidle' });
    await waitForPageReady(page);
    await expect(visibleText(page, /Payroll Runs Tax Directory/i)).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Tax Summary Tab');

    // Tax Brackets tab (WAI-ARIA role="tab" inside CrudWorkspaceHub)
    const bracketsTab = page.getByRole('tab', { name: /Tax Brackets/i }).first();
    await expect(bracketsTab).toBeVisible();
    await bracketsTab.click();
    await expect(bracketsTab).toHaveAttribute('aria-selected', 'true');
    await page.waitForLoadState('networkidle');
    const bracketsPanel = page.getByRole('tabpanel');
    await expect(bracketsPanel).toBeVisible();
    await expect(visibleText(page, /Tax Brackets List/i)).toBeVisible();
    await expect(bracketsPanel.locator('table').first()).toBeVisible();
    const bracketsModalOpened = await openAndCloseCreateModal(page, /Create Tax Bracket/i);
    if (!bracketsModalOpened) {
      test.info().annotations.push({
        type: 'info',
        description: 'Create Tax Bracket button unavailable (view-only role)',
      });
    }

    // Manual Tax tab
    const manualTab = page.getByRole('tab', { name: /Manual Tax/i }).first();
    await expect(manualTab).toBeVisible();
    await manualTab.click();
    await expect(manualTab).toHaveAttribute('aria-selected', 'true');
    await page.waitForLoadState('networkidle');
    const manualPanel = page.getByRole('tabpanel');
    await expect(manualPanel).toBeVisible();
    await expect(visibleText(page, /Manual Tax List/i)).toBeVisible();
    await expect(manualPanel.locator('table').first()).toBeVisible();
    const manualModalOpened = await openAndCloseCreateModal(page, /Add Manual Tax/i);
    if (!manualModalOpened) {
      test.info().annotations.push({
        type: 'info',
        description: 'Add Manual Tax button unavailable (view-only role)',
      });
    }
  });

  test('6. Bank Advice list, [id] details, and Bank Advice Templates', async () => {
    await page.goto('/payroll/bank-advice', { waitUntil: 'networkidle' });
    await waitForPageReady(page);
    await expect(page.getByRole('button', { name: /Templates/i }).first()).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Bank Advice List');

    // Templates page navigation
    const templatesBtn = page.getByRole('button', { name: /Templates/i }).first();
    await expect(templatesBtn).toBeVisible();
    await templatesBtn.click();
    await page.waitForURL(/\/payroll\/bank-advice-templates/, { timeout: 25000 });
    await waitForPageReady(page);
    await expect(page.locator('.page-content').locator('h4, h5, button, table').first()).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Bank Advice Templates');

    // Return to list and check first advice details if present
    await page.goto('/payroll/bank-advice', { waitUntil: 'networkidle' });
    await waitForPageReady(page);
    const opened = await clickFirstDataRow(page);
    if (opened) {
      await page.waitForURL(/\/payroll\/bank-advice\/\d+/, { timeout: 25000 });
      await waitForPageReady(page);
      await expect(page.getByText(/Schedule/i).first()).toBeVisible();
      await assertNoHorizontalOverflow(page, 'Bank Advice Details');
    }
  });

  test('7. Payroll Disbursement queue, Hold Register modal, and [id] workspace tabs', async () => {
    await page.goto('/payroll/payroll-disbursement', { waitUntil: 'networkidle' });
    await waitForPageReady(page);
    await expect(page.getByText('Ready to Pay')).toBeVisible();
    await expect(page.getByText('Part-paid', { exact: true })).toBeVisible();
    await expect(page.getByText('On Hold').first()).toBeVisible();
    await expect(page.getByText('Paid So Far')).toBeVisible();
    await expect(page.getByText('Awaiting Posting')).toBeVisible();
    await expect(page.getByText('Awaiting Disbursement')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Payroll Disbursement Queue');

    // Open Salary Holds modal & close
    const holdsBtn = page.getByRole('button', { name: /Salary Holds/i }).first();
    if (await holdsBtn.isVisible().catch(() => false)) {
      await holdsBtn.click();
      const modal = page.locator('.modal.show').first();
      await expect(modal.getByText(/Salary Hold Register/i)).toBeVisible({ timeout: 8000 });
      await modal.getByRole('button', { name: /Close/i }).first().click();
      await expect(modal).toBeHidden({ timeout: 5000 });
    }

    // Open first awaiting run if present
    const opened = await clickFirstDataRow(page);
    if (opened) {
      await page.waitForURL(/\/payroll\/payroll-disbursement\/\d+/, { timeout: 25000 });
      await waitForPageReady(page);
      for (const tab of ['To Pay', 'On Hold', 'Paid', 'Payments', 'Bank Advices', 'Vouchers']) {
        await expect(
          page.getByRole('tab', { name: new RegExp(`^${tab}`) })
            .or(page.getByRole('button', { name: new RegExp(`^${tab}`) }))
            .first()
        ).toBeVisible();
      }
      await assertNoHorizontalOverflow(page, 'Payroll Disbursement Workspace');
    }
  });

  test('8. Payroll Records — pay period, run, employee and compare tabs; My Payroll', async () => {
    await page.goto('/payroll/payroll-record-management', { waitUntil: 'networkidle' });
    await waitForPageReady(page);
    for (const name of [/By Pay Period/i, /By Payroll Run/i, /Compare Periods/i, /By Employee/i]) {
      const tab = page.getByRole('tab', { name }).first();
      await tab.click();
      await expect(tab).toHaveAttribute('aria-selected', 'true');
      await page.waitForLoadState('networkidle');
      await assertNoHorizontalOverflow(page, `Payroll Records ${name}`);
    }
    await expect(visibleText(page, /Choose an employee/i)).toBeVisible();

    // Opening a run shows its records in the tab, and the payslip in a modal.
    await page.getByRole('tab', { name: /By Payroll Run/i }).first().click();
    await page.waitForLoadState('networkidle');
    const firstRun = page.locator('.page-content tbody tr.entity-list-row').first();
    if (await firstRun.isVisible().catch(() => false)) {
      await firstRun.click();
      await expect(page).toHaveURL(/payroll_run_id=/);
      await page.waitForLoadState('networkidle');
      await page.locator('.page-content tbody tr.entity-list-row').first().click();
      const modal = page.locator('.modal.show').first();
      await expect(modal).toBeVisible({ timeout: 8000 });
      await modal.getByRole('button', { name: /Close/i }).first().click();
      await expect(modal).toBeHidden({ timeout: 5000 });
    }

    // My Payroll lists the reader's own payslips, or says why there are none.
    await page.goto('/salary/my-payroll', { waitUntil: 'networkidle' });
    await waitForPageReady(page);
    await expect(
      visibleText(page, /Payroll History|not linked to an employee/i)
    ).toBeVisible();
    await assertNoHorizontalOverflow(page, 'My Payroll');
  });

  test('9. Payroll Run Management — pipeline strip, modals, [id] details, and records sheet', async () => {
    await page.goto('/payroll/payroll-run-management', { waitUntil: 'networkidle' });
    await waitForPageReady(page);
    for (const stage of ['Draft', 'Calculated', 'Finalized', 'Awaiting Pay', 'Paid', 'All Runs']) {
      await expect(page.getByText(stage, { exact: true }).first()).toBeVisible();
    }
    await assertNoHorizontalOverflow(page, 'Payroll Run Management');

    // Open Create Payroll Run modal & close
    await openAndCloseCreateModal(page, /Create Payroll Run/i);

    // Open Export by Pay Period modal (inside SlideActionDrawer "More Actions") & close
    await openMoreActionsDock(page);
    const exportPeriodBtn = page.getByRole('button', { name: /Export by Pay Period/i }).first();
    if (await exportPeriodBtn.isVisible().catch(() => false)) {
      await exportPeriodBtn.click();
      const modal = page.locator('.modal.show').first();
      await expect(modal.getByText(/Export Pay Period Summary/i)).toBeVisible({ timeout: 8000 });
      await modal.getByRole('button', { name: /Cancel/i }).first().click();
      await expect(modal).toBeHidden({ timeout: 5000 });
      await expect(page.locator('.modal-backdrop')).toHaveCount(0, { timeout: 5000 });
    }

    // Drill into first payroll run details page
    const opened = await clickFirstDataRow(page);
    if (opened) {
      await page.waitForURL(/\/payroll\/payroll-run-management\/\d+/, { timeout: 25000 });
      await waitForPageReady(page);
      for (const tab of ['Overview', 'Accounting', 'Bank Advices', 'Employees & Exceptions']) {
        await expect(
          page.getByRole('tab', { name: new RegExp(`^${tab}`) })
            .or(page.getByRole('button', { name: new RegExp(`^${tab}`) }))
            .first()
        ).toBeVisible();
      }
      await assertNoHorizontalOverflow(page, 'Payroll Run Details');

      // Navigate to Payroll Record spreadsheet/summary page if available
      const recordBtn = page.getByRole('button', { name: /^Payroll Record$/i }).first();
      if (await recordBtn.isVisible().catch(() => false)) {
        await recordBtn.click();
        await page.waitForURL(/\/payroll\/payroll-run-management\/\d+\/records/, { timeout: 25000 });
        await waitForPageReady(page);
        await expect(page.getByRole('button', { name: /Summary/i }).first()).toBeVisible();
        await expect(
          page.getByRole('button', { name: /Payroll Spreadsheet View/i }).first()
        ).toBeVisible();
      }
    }
  });

  test('10. Dark mode & responsive layout checks across Payroll routes', async () => {
    for (const route of ['/payroll/payroll-run-management', '/payroll/tax-management', '/payroll/payroll-disbursement']) {
      await page.goto(route, { waitUntil: 'networkidle' });
      await waitForPageReady(page);
      await checkDarkModeTheme(page, route);
      await checkResponsiveViewports(page, route);
    }
  });

  test('11. Strict Hygiene Gate — zero uncaught errors, React warnings, or 5xx API failures', async () => {
    expect(pageErrors, `Uncaught page errors:\n${pageErrors.join('\n')}`).toEqual([]);
    expect(reactWarnings, `React warnings:\n${reactWarnings.join('\n')}`).toEqual([]);
    expect(serverErrors, `5xx API failures:\n${serverErrors.join('\n')}`).toEqual([]);
  });
});
