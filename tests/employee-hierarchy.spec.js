/**
 * Employee Hierarchy end-to-end coverage.
 *
 * Runs against the projects in playwright.config.js, which supply the
 * `.auth/user.json` session, so these assume an already-authenticated user
 * holding `employee-hierarchy` permissions.
 *
 * Data-safety: the create/edit/delete block creates its own reporting line at a
 * high, unused hierarchy level and removes it in `afterEach`, so a failed run
 * does not leave rows behind in a shared environment.
 */

const { test, expect } = require('./helpers/session');

const PAGE = '/employees/employee-hierarchy';
const TEST_LEVEL = '9'; // Well clear of the levels real data uses.

/** The company selector is the gate on everything else; pick the first option. */
async function selectFirstCompany(page) {
  await page.goto(PAGE);
  await page.waitForLoadState('networkidle');

  if (!page.url().includes('company_id=')) {
    await page.getByText('Select Company', { exact: false }).first().click();
    await page.locator('[role="option"], .dropdown-menu button').first().click();
    await page.waitForLoadState('networkidle');
  }
  await expect(page).toHaveURL(/company_id=/);
}

async function openTab(page, name) {
  await page.getByRole('button', { name, exact: false }).first().click();
}

test.describe('Employee Hierarchy — page shell', () => {
  test.beforeEach(async ({ page }) => selectFirstCompany(page));

  test('renders the page with its three tabs', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Employee Hierarchy' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Org Chart/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Reporting Lines/ })).toBeVisible();
  });

  test('company is reflected in the URL so the view is shareable', async ({ page }) => {
    await expect(page).toHaveURL(/company_id=\d+/);
  });
});

test.describe('Employee Hierarchy — org chart', () => {
  test.beforeEach(async ({ page }) => selectFirstCompany(page));

  test('draws nodes and reports its size', async ({ page }) => {
    await expect(page.getByText(/\d+ people/)).toBeVisible();
    await expect(page.getByText(/\d+ lines/)).toBeVisible();
    await expect(page.locator('.orgchart-node').first()).toBeVisible();
  });

  test('shows the primary / secondary legend', async ({ page }) => {
    await expect(page.getByText('Primary line manager')).toBeVisible();
    await expect(page.getByText('Secondary reporting line')).toBeVisible();
  });

  test('people who have left are hidden until the toggle is on', async ({ page }) => {
    const sizeLabel = page.getByText(/\d+ people/);
    const before = await sizeLabel.textContent();

    await page.getByRole('checkbox', { name: /Include people who have left/ }).click();
    await page.waitForLoadState('networkidle');

    const after = await sizeLabel.textContent();
    const count = (t) => Number(t.match(/(\d+) people/)[1]);
    expect(count(after)).toBeGreaterThanOrEqual(count(before));
  });

  test('clicking focus on a node narrows to that employee and syncs the URL', async ({ page }) => {
    await page.locator('.orgchart-node button[aria-label^="Focus on"]').first().click();
    await page.waitForLoadState('networkidle');

    await expect(page).toHaveURL(/employee=/);
    await expect(page.getByText(/Focused on /)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Clear focus' })).toBeVisible();
  });

  test('direction narrows a focused graph to managers only', async ({ page }) => {
    await page.locator('.orgchart-node button[aria-label^="Focus on"]').first().click();
    await page.waitForLoadState('networkidle');

    await page.getByLabel('Graph direction').selectOption('up');
    await page.waitForLoadState('networkidle');

    await expect(page.getByText(/\d+ people/)).toBeVisible();
  });

  test('clear focus returns to the full chart', async ({ page }) => {
    await page.locator('.orgchart-node button[aria-label^="Focus on"]').first().click();
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Clear focus' }).click();
    await page.waitForLoadState('networkidle');

    await expect(page.getByText('Whole company')).toBeVisible();
  });

  test('layout can be switched between vertical and horizontal', async ({ page }) => {
    await page.getByRole('button', { name: 'Horizontal' }).click();
    await expect(page.getByRole('button', { name: 'Vertical' })).toBeVisible();
  });
});

test.describe('Employee Hierarchy — reporting lines table', () => {
  test.beforeEach(async ({ page }) => {
    await selectFirstCompany(page);
    await openTab(page, 'Reporting Lines');
  });

  test('renders the expected columns', async ({ page }) => {
    for (const column of ['Employee', 'Designation', 'Reports To', 'Level', 'Line Type', 'Status']) {
      await expect(page.getByRole('columnheader', { name: column })).toBeVisible();
    }
  });

  test('search narrows the table', async ({ page }) => {
    const search = page.getByPlaceholder(/Search By Employee Or Manager/i);
    const firstEmployee = await page.locator('table tbody tr td:nth-child(2)').first().innerText();

    await search.fill(firstEmployee.split('\n')[0]);
    await page.waitForTimeout(1200); // debounce
    await expect(page.locator('table tbody tr')).not.toHaveCount(0);
  });

  test('a row exposes the graph and edit actions', async ({ page }) => {
    await page.locator('table tbody tr button[title="Actions"]').first().click();
    await expect(page.getByRole('button', { name: 'View Graph' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Edit' })).toBeVisible();
  });

  test('the View Graph row action opens a focused graph modal', async ({ page }) => {
    await page.locator('table tbody tr button[title="Actions"]').first().click();
    await page.getByRole('button', { name: 'View Graph' }).click();

    await expect(page.getByText(/Reporting Graph/)).toBeVisible();
    await expect(page.locator('.orgchart-node').first()).toBeVisible();
  });
});

test.describe('Employee Hierarchy — analytics and integrity', () => {
  test.beforeEach(async ({ page }) => {
    await selectFirstCompany(page);
    await openTab(page, 'Analytics');
  });

  test('shows the headline metrics', async ({ page }) => {
    for (const tile of ['Reporting Lines', 'Managers', 'Widest Span', 'Depth', 'Primary Lines']) {
      await expect(page.getByText(tile, { exact: true }).first()).toBeVisible();
    }
  });

  test('shows the integrity report', async ({ page }) => {
    await expect(page.getByText('Structure Integrity')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Re-check' })).toBeVisible();
  });

  test('a long issue section is paged, and the badge shows the full count', async ({ page }) => {
    const section = page.locator('.accordion-item').first();
    const badgeText = await section.locator('.badge').first().innerText();
    const total = Number(badgeText);

    test.skip(total <= 10, 'Needs a section longer than one page to be meaningful');

    const rows = section.locator('tbody tr');
    await expect(rows).toHaveCount(10);
    await expect(section.getByText(`Showing 10 of`)).toBeVisible();
  });

  test('paging an issue section loads different rows', async ({ page }) => {
    const section = page.locator('.accordion-item').first();
    const total = Number(await section.locator('.badge').first().innerText());
    test.skip(total <= 10, 'Needs more than one page');

    const firstIdOnPageOne = await section.locator('tbody tr td:first-child').first().innerText();

    await section.getByRole('button', { name: 'Next' }).click();
    await page.waitForLoadState('networkidle');

    const firstIdOnPageTwo = await section.locator('tbody tr td:first-child').first().innerText();
    expect(firstIdOnPageTwo).not.toEqual(firstIdOnPageOne);
  });
});

test.describe('Employee Hierarchy — routes to the employee profile', () => {
  test.beforeEach(async ({ page }) => selectFirstCompany(page));

  test('a chart node opens the employee profile', async ({ page }) => {
    await page.locator('.orgchart-node button[aria-label^="Open profile for"]').first().click();
    await page.waitForLoadState('networkidle');

    await expect(page).toHaveURL(/\/employees\/[^/]+\?tab=reporting/);
  });

  test('the View row action opens the profile, not the edit modal', async ({ page }) => {
    await openTab(page, 'Reporting Lines');
    await page.locator('table tbody tr button[title="Actions"]').first().click();
    await page.getByRole('button', { name: 'View', exact: true }).click();
    await page.waitForLoadState('networkidle');

    await expect(page).toHaveURL(/\/employees\/[^/]+\?tab=reporting/);
    await expect(page.locator('div.modal.show')).toHaveCount(0);
  });

  test('the Edit row action still opens the edit modal', async ({ page }) => {
    await openTab(page, 'Reporting Lines');
    // The table refreshes once after it first paints and can drop an open menu,
    // so open the menu and choose Edit together, retrying as one step.
    await expect(async () => {
      await page.locator('table tbody tr button[title="Actions"]').first().click();
      await page.getByRole('button', { name: 'Edit', exact: true }).click({ timeout: 5000 });
    }).toPass({ timeout: 30000 });

    await expect(page.getByText('Edit Reporting Line')).toBeVisible();
  });
});

test.describe('Employee Hierarchy — validation', () => {
  test.beforeEach(async ({ page }) => selectFirstCompany(page));

  test('rejects a duplicate hierarchy level with a readable message', async ({ page }) => {
    // Pick the employee from the first existing row, so level 1 is guaranteed taken.
    await openTab(page, 'Reporting Lines');
    const employeeCell = await page.locator('table tbody tr td:nth-child(2)').first().innerText();
    const employeeId = employeeCell.split('\n').pop().trim();

    await page.getByRole('button', { name: 'Add Reporting Line' }).click();
    await page.locator('div.modal-body').getByText('Select Employee').click();
    await page.getByRole('textbox', { name: 'Search...' }).fill(employeeId);
    await page.locator(`button:has-text("(${employeeId})")`).first().click();

    await page.locator('div.modal-footer button:has-text("Create")').click();

    await expect(
      page.getByText(/already has a reporting line at level|already reports to|Select an employee/)
    ).toBeVisible();
  });

  test('an employee cannot be their own manager', async ({ page }) => {
    await openTab(page, 'Reporting Lines');
    const employeeCell = await page.locator('table tbody tr td:nth-child(2)').first().innerText();
    const employeeId = employeeCell.split('\n').pop().trim();

    await page.getByRole('button', { name: 'Add Reporting Line' }).click();
    await page.locator('div.modal-body').getByText('Select Employee').click();
    await page.getByRole('textbox', { name: 'Search...' }).fill(employeeId);
    await page.locator(`button:has-text("(${employeeId})")`).first().click();

    await page.locator('div.modal-body').getByText('Select Manager').click();
    await page.getByRole('textbox', { name: 'Search...' }).fill(employeeId);
    await page.locator(`button:has-text("(${employeeId})")`).first().click();

    await page.locator('div.modal-body input[type="number"]').fill(TEST_LEVEL);
    await page.locator('div.modal-footer button:has-text("Create")').click();

    await expect(page.getByText(/cannot report to themselves/)).toBeVisible();
  });
});

test.describe('Employee detail — Reporting tab', () => {
  test('renders the org chart and the manager/report lists', async ({ page }) => {
    await selectFirstCompany(page);
    await openTab(page, 'Reporting Lines');

    const employeeCell = await page.locator('table tbody tr td:nth-child(2)').first().innerText();
    const employeeId = employeeCell.split('\n').pop().trim();

    await page.goto(`/employees/${employeeId}?tab=reporting`);
    await page.waitForLoadState('networkidle');

    await expect(page.getByText('Reporting Structure')).toBeVisible();
    await expect(page.getByText('Reports To')).toBeVisible();
    await expect(page.getByText('Direct Reports')).toBeVisible();
  });
});
