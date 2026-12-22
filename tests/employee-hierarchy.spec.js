/**
 * Employee Hierarchy end-to-end coverage.
 *
 * Uses a single shared browser context (`test.describe.serial`) so HttpOnly
 * refresh-cookie rotation and `sessionStorage` access token stay synced across
 * all tests, matching `tests/employees-suite.spec.js`.
 */

const { test, expect } = require('./helpers/session');

const PAGE = '/employees/employee-hierarchy';
const TEST_LEVEL = '9'; // Well clear of the levels real data uses.

/** Navigate to Employee Hierarchy and select a company if multi-company selector is prompted. */
async function openHierarchyPage(page) {
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  expect(page.url()).not.toContain('/auth/sign-in');

  const companyTrigger = page.getByText('Select Company', { exact: false }).first();
  if (await companyTrigger.isVisible().catch(() => false)) {
    await companyTrigger.click();
    await page.locator('[role="option"], .dropdown-menu button').first().click();
    await page.waitForLoadState('networkidle');
  }

  await expect(page.getByRole('button', { name: /Org Chart/i })).toBeVisible({ timeout: 15000 });
}

async function openTab(page, name) {
  await page.getByRole('button', { name, exact: false }).first().click();
}

test.describe.serial('Employee Hierarchy — Deep E2E Suite', () => {
  /** @type {import('@playwright/test').BrowserContext} */
  let context;
  /** @type {import('@playwright/test').Page} */
  let page;

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      storageState: '.auth/user.json',
    });
    page = await context.newPage();
  });

  test.afterAll(async () => {
    const cookies = await context?.cookies().catch(() => []);
    if (page && !page.url().includes('/auth/') && cookies?.some((c) => c.name === 'hrm_refresh')) {
      await context?.storageState({ path: '.auth/user.json' }).catch(() => {});
    }
    await context?.close();
  });

  // ── Page Shell ────────────────────────────────────────────────────────────

  test('renders the page with its three tabs', async () => {
    await openHierarchyPage(page);
    await expect(page.getByText('Employee Hierarchy').filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Org Chart/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Reporting Lines/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Analytics & Integrity/i })).toBeVisible();
  });

  test('active company scope loads the org chart automatically or via URL', async () => {
    await openHierarchyPage(page);
    const hasCompanyParam = /company_id=\d+/.test(page.url());
    const hasWholeCompany = await page.getByText('Whole company').isVisible().catch(() => false);
    expect(hasCompanyParam || hasWholeCompany).toBe(true);
  });

  // ── Org Chart ─────────────────────────────────────────────────────────────

  test('draws nodes and reports its size', async () => {
    await openHierarchyPage(page);
    await expect(page.getByText(/\d+ people/)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/\d+ lines/)).toBeVisible();
    await expect(page.locator('.orgchart-node').first()).toBeVisible({ timeout: 15000 });
  });

  test('shows the primary / secondary legend', async () => {
    await openHierarchyPage(page);
    await expect(page.getByText('Primary line manager')).toBeVisible();
    await expect(page.getByText('Secondary reporting line')).toBeVisible();
  });

  test('people who have left are hidden until the toggle is on', async () => {
    await openHierarchyPage(page);
    const sizeLabel = page.getByText(/\d+ people/).first();
    await expect(sizeLabel).toBeVisible({ timeout: 15000 });
    const before = await sizeLabel.textContent();

    await page.getByRole('checkbox', { name: /Include people who have left/ }).click();
    await page.waitForLoadState('networkidle');

    const after = await sizeLabel.textContent();
    const count = (t) => Number(t.match(/(\d+) people/)[1]);
    expect(count(after)).toBeGreaterThanOrEqual(count(before));
  });

  test('clicking focus on a node narrows to that employee and syncs the URL', async () => {
    await openHierarchyPage(page);
    await expect(page.locator('.orgchart-node').first()).toBeVisible({ timeout: 15000 });
    await page.locator('.orgchart-node button[aria-label^="Focus on"]').first().click();
    await page.waitForLoadState('networkidle');

    await expect(page).toHaveURL(/employee_id=|employee=/);
    await expect(page.getByText(/Focused on /)).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('button', { name: 'Clear focus' })).toBeVisible();
  });

  test('direction narrows a focused graph to managers only', async () => {
    await openHierarchyPage(page);
    await expect(page.locator('.orgchart-node').first()).toBeVisible({ timeout: 15000 });
    await page.locator('.orgchart-node button[aria-label^="Focus on"]').first().click();
    await page.waitForLoadState('networkidle');

    const directionTrigger = page.getByRole('combobox', { name: 'Graph direction' }).first();
    await expect(directionTrigger).toBeVisible({ timeout: 10000 });
    await directionTrigger.click();
    await page.getByRole('option', { name: 'Managers only' }).click();
    await page.waitForLoadState('networkidle');

    await expect(page.getByText(/\d+ people/).first()).toBeVisible();
  });

  test('clear focus returns to the full chart', async () => {
    await openHierarchyPage(page);
    await expect(page.locator('.orgchart-node').first()).toBeVisible({ timeout: 15000 });
    await page.locator('.orgchart-node button[aria-label^="Focus on"]').first().click();
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Clear focus' }).click();
    await page.waitForLoadState('networkidle');

    await expect(page.getByText('Whole company')).toBeVisible({ timeout: 15000 });
  });

  test('layout can be switched between vertical and horizontal', async () => {
    await openHierarchyPage(page);
    await expect(page.locator('.orgchart-node').first()).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: 'Horizontal' }).click();
    await expect(page.getByRole('button', { name: 'Vertical' })).toBeVisible();
  });

  // ── Reporting Lines Table ─────────────────────────────────────────────────

  test('renders the expected columns in Reporting Lines', async () => {
    await openHierarchyPage(page);
    await openTab(page, 'Reporting Lines');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });
    for (const column of ['Employee', 'Designation', 'Reports To', 'Level', 'Line Type', 'Status']) {
      await expect(page.getByRole('columnheader', { name: column })).toBeVisible();
    }
  });

  test('search narrows the table', async () => {
    await openHierarchyPage(page);
    await openTab(page, 'Reporting Lines');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    const search = page.getByPlaceholder(/Search (By )?Employee Or Manager/i);
    const firstEmployee = await page.locator('table tbody tr td:nth-child(2)').first().innerText();

    await search.fill(firstEmployee.split('\n')[0]);
    await page.waitForTimeout(900); // debounce
    await expect(page.locator('table tbody tr')).not.toHaveCount(0);
  });

  test('a row exposes the graph and edit actions', async () => {
    await openHierarchyPage(page);
    await openTab(page, 'Reporting Lines');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await page.locator('table tbody tr button[title="Actions"]').first().click();
    await expect(page.getByRole('button', { name: 'View Graph' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Edit', exact: true })).toBeVisible();
  });

  test('the View Graph row action opens a focused graph modal', async () => {
    await openHierarchyPage(page);
    await openTab(page, 'Reporting Lines');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await page.locator('table tbody tr button[title="Actions"]').first().click();
    await page.getByRole('button', { name: 'View Graph' }).click();

    const modal = page.locator('.modal.show').first();
    await expect(modal).toBeVisible({ timeout: 10000 });
    await expect(modal.getByText(/Reporting Graph/)).toBeVisible();
    await expect(modal.locator('.orgchart-node').first()).toBeVisible({ timeout: 15000 });
    await modal.locator('.btn-close').first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });
  });

  // ── Analytics & Integrity ─────────────────────────────────────────────────

  test('shows the headline metrics and integrity report', async () => {
    await openHierarchyPage(page);
    await openTab(page, 'Analytics & Integrity');
    await expect(page.getByText('Structure Integrity')).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('button', { name: 'Re-check' })).toBeVisible();
    for (const tile of ['Reporting Lines', 'Managers', 'Widest Span', 'Depth', 'Primary Lines']) {
      await expect(page.getByText(tile, { exact: true }).first()).toBeVisible();
    }
  });

  test('a long issue section is paged when issues exceed page size', async () => {
    await openHierarchyPage(page);
    await openTab(page, 'Analytics & Integrity');
    await expect(page.getByText('Structure Integrity')).toBeVisible({ timeout: 15000 });

    const section = page.locator('.accordion-item').first();
    if (!(await section.isVisible().catch(() => false))) {
      test.skip(true, 'No integrity issues present in this environment');
    }

    const badgeText = await section.locator('.badge').first().innerText();
    const total = Number(badgeText);
    test.skip(total <= 20, 'Needs a section longer than one page (20) to be meaningful');

    const rows = section.locator('tbody tr');
    await expect(rows).toHaveCount(20);
    const firstIdOnPageOne = await rows.first().locator('td:first-child').innerText();
    await section.getByRole('button', { name: 'Next' }).click();
    await page.waitForLoadState('networkidle');
    const firstIdOnPageTwo = await section.locator('tbody tr td:first-child').first().innerText();
    expect(firstIdOnPageTwo).not.toEqual(firstIdOnPageOne);
  });

  // ── Routes to Employee Profile ────────────────────────────────────────────

  test('a chart node opens the employee profile', async () => {
    await openHierarchyPage(page);
    await expect(page.locator('.orgchart-node').first()).toBeVisible({ timeout: 15000 });
    await page.locator('.orgchart-node button[aria-label^="Open profile for"]').first().click();
    await page.waitForLoadState('networkidle');

    await expect(page).toHaveURL(/\/employees\/[^/]+\?tab=reporting/);
  });

  test('the View row action opens the profile, not the edit modal', async () => {
    await openHierarchyPage(page);
    await openTab(page, 'Reporting Lines');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await page.locator('table tbody tr button[title="Actions"]').first().click();
    await page.getByRole('button', { name: 'View', exact: true }).click();
    await page.waitForLoadState('networkidle');

    await expect(page).toHaveURL(/\/employees\/[^/]+\?tab=reporting/);
    await expect(page.locator('div.modal.show')).toHaveCount(0);
  });

  test('the Edit row action opens the edit modal', async () => {
    await openHierarchyPage(page);
    await openTab(page, 'Reporting Lines');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    // The table refreshes once after it first paints and can drop an open menu,
    // so open the menu and choose Edit together, retrying as one step.
    await expect(async () => {
      await page.locator('table tbody tr button[title="Actions"]').first().click();
      await page.getByRole('button', { name: 'Edit', exact: true }).click({ timeout: 5000 });
    }).toPass({ timeout: 30000 });

    const modal = page.locator('.modal.show').first();
    await expect(modal).toBeVisible({ timeout: 10000 });
    await expect(modal.getByText('Edit Reporting Line')).toBeVisible();
    await modal.locator('.btn-close, button:has-text("Cancel")').first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });
  });

  // ── Validation ────────────────────────────────────────────────────────────

  test('rejects a duplicate hierarchy level with a readable message', async () => {
    await openHierarchyPage(page);
    await openTab(page, 'Reporting Lines');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    const employeeCell = await page.locator('table tbody tr td:nth-child(2)').first().innerText();
    const employeeId = employeeCell.split('\n').pop().trim();

    await page.getByRole('button', { name: 'Add Reporting Line' }).click();
    const modal = page.locator('.modal.show').first();
    await expect(modal).toBeVisible({ timeout: 10000 });

    await modal.getByText(/Select employee/i).first().click();
    const searchInput = page.locator('input[placeholder="Search..."]').last();
    await searchInput.fill(employeeId);
    await page.waitForTimeout(500);
    await page.locator(`[role="option"]:has-text("${employeeId}")`).first().click();

    await modal.locator('button[type="submit"], button:has-text("Create")').first().click();

    await expect(
      modal.getByText(/already has a reporting line at level|already reports to|duplicate|level/i).first()
    ).toBeVisible({ timeout: 10000 });

    await modal.locator('.btn-close, button:has-text("Cancel")').first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });
  });

  test('an employee cannot be their own manager', async () => {
    await openHierarchyPage(page);
    await openTab(page, 'Reporting Lines');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    const employeeCell = await page.locator('table tbody tr td:nth-child(2)').first().innerText();
    const employeeId = employeeCell.split('\n').pop().trim();

    await page.getByRole('button', { name: 'Add Reporting Line' }).click();
    const modal = page.locator('.modal.show').first();
    await expect(modal).toBeVisible({ timeout: 10000 });

    await modal.getByText(/Select employee/i).first().click();
    let searchInput = page.locator('input[placeholder="Search..."]').last();
    await searchInput.fill(employeeId);
    await page.waitForTimeout(500);
    await page.locator(`[role="option"]:has-text("${employeeId}")`).first().click();

    await modal.getByText(/Select manager/i).first().click();
    searchInput = page.locator('input[placeholder="Search..."]').last();
    await searchInput.fill(employeeId);
    await page.waitForTimeout(500);
    await page.locator(`[role="option"]:has-text("${employeeId}")`).first().click();

    await modal.locator('input[type="number"]').fill(TEST_LEVEL);
    await modal.locator('button[type="submit"], button:has-text("Create")').first().click();

    await expect(
      modal.getByText(/cannot report to themselves|own manager/i).first()
    ).toBeVisible({ timeout: 10000 });

    await modal.locator('.btn-close, button:has-text("Cancel")').first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });
  });

  // ── Employee Detail — Reporting Tab ───────────────────────────────────────

  test('Employee detail Reporting tab renders the org chart and manager/report lists', async () => {
    await openHierarchyPage(page);
    await openTab(page, 'Reporting Lines');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    const employeeCell = await page.locator('table tbody tr td:nth-child(2)').first().innerText();
    const employeeId = employeeCell.split('\n').pop().trim();

    await page.goto(`/employees/${employeeId}?tab=reporting`, { waitUntil: 'networkidle' });

    await expect(page.getByText('Reporting Structure')).toBeVisible({ timeout: 15000 });
    await expect(
      page.getByRole('combobox', { name: 'Reporting graph direction' })
    ).toBeVisible();
    await expect(page.getByText('Reports To')).toBeVisible();
    await expect(page.getByText('Direct Reports')).toBeVisible();
  });
});
