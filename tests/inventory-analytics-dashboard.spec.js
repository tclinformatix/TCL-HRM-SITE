/**
 * Inventory Analytics, end to end.
 *
 * Runs against the projects in playwright.config.js, which supply the
 * `.auth/user.json` session and every viewport from 1920 wide down to a 375px
 * phone, so each invariant below is checked at each width.
 *
 * Assumes an authenticated user holding `inventory-analytics:view` and
 * `stock-analytics:view` with a company selected. Bands a user may not see are
 * skipped, not failed -- permission gating is the point of the page.
 *
 * Read-only by design. The only thing asserted about creating a document is
 * that the module's own modal opens and closes; nothing is submitted, because a
 * stock movement in a shared environment cannot be undone by an `afterEach`.
 */

const { test, expect } = require('./helpers/session');

const INVENTORY = '/dashboards/inventory-analytics';

/** Wait for the manifest and the first widget round-trip to settle. */
async function openInventory(page, query = '') {
  await page.goto(`${INVENTORY}${query}`);
  await page.waitForLoadState('networkidle');
  await expect(page.getByText('Inventory Analytics').filter({ visible: true }).first()).toBeVisible();
  if (await page.getByText('Choose a company to see its stock').count()) {
    test.skip(true, 'No company is selected for this user.');
  }
}

test.describe('Inventory Analytics — the page loads with every band the grant allows', () => {
  test.beforeEach(async ({ page }) => openInventory(page));

  test('greets the reader and shows the stock value', async ({ page }) => {
    await expect(page.getByText(/Good (morning|afternoon|evening|night),/).first()).toBeVisible();
    await expect(page.getByText('stock value', { exact: true }).first()).toBeVisible();
  });

  test('draws the three KPI groups', async ({ page }) => {
    await expect(page.getByText('Position', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Health', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Flow', { exact: true }).first()).toBeVisible();
  });

  test('renders the stock, movement and valuation bands', async ({ page }) => {
    for (const heading of [
      'Where the stock is', 'Received vs consumed', 'Most issued',
      'Value by category', 'Lowest cover',
    ]) {
      await expect(page.getByText(heading, { exact: true }).first()).toBeVisible();
    }
  });

  test('approvals sit inside the page, beside the reader\'s own work', async ({ page }) => {
    const approvals = page.getByText('Inventory approvals').first();
    if (await approvals.count() === 0) test.skip(true, 'This user holds no approval grant.');
    await expect(approvals).toBeVisible();
  });

  test('logs no page errors and no analytics endpoint fails', async ({ page }) => {
    const failures = [];
    page.on('pageerror', (error) => failures.push(String(error)));
    page.on('response', (response) => {
      if (response.url().includes('/api/analytics/inventory/') && response.status() >= 500) {
        failures.push(`${response.status()} ${response.url()}`);
      }
    });
    await page.reload();
    await page.waitForLoadState('networkidle');
    expect(failures).toEqual([]);
  });
});

test.describe('Every figure goes somewhere, carrying its filters', () => {
  test.beforeEach(async ({ page }) => openInventory(page));

  test('every inventory link in the KPI rail names the company', async ({ page }) => {
    const hrefs = await page.locator('.page-content a[href*="/inventory-management/"]').evaluateAll(
      (links) => links.map((link) => link.getAttribute('href')));
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) {
      expect(href).toMatch(/company=/);
    }
  });

  test('choosing a warehouse puts it in the URL and in the stock links', async ({ page }) => {
    const picker = page.getByLabel('Warehouse');
    const options = await picker.locator('option').evaluateAll(
      (nodes) => nodes.map((node) => node.value).filter(Boolean));
    if (!options.length) test.skip(true, 'No warehouse is visible to this user.');

    await picker.selectOption(options[0]);
    await expect(page).toHaveURL(new RegExp(`warehouse=${options[0]}`));
    await page.waitForLoadState('networkidle');

    const balance = page.locator('a[href*="tab=balance"]').first();
    await expect(balance).toHaveAttribute('href', new RegExp(`warehouse=${options[0]}`));
  });

  test('the trend window is a URL parameter', async ({ page }) => {
    await page.getByRole('button', { name: '24M' }).click();
    await expect(page).toHaveURL(/trend=24/);
    await expect(page.getByRole('button', { name: '24M' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('the stock value tile opens the balance list filtered to stock on hand', async ({ page }) => {
    await page.getByText('Stock value', { exact: true }).first().click();
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(/\/inventory-management\/stock-management/);
    await expect(page).toHaveURL(/tab=balance/);
    await expect(page).toHaveURL(/has_stock=true/);
  });
});

test.describe('Work can be started from the dashboard', () => {
  test.beforeEach(async ({ page }) => openInventory(page));

  test('the New menu opens a module\'s own form, and cancelling changes nothing', async ({ page }) => {
    const newMenu = page.getByRole('button', { name: /^New$/ });
    if (await newMenu.count() === 0) test.skip(true, 'This user may create no stock document.');
    await newMenu.first().click();

    const item = page.getByRole('button', { name: 'Stock transfer' })
      .or(page.getByText('Stock transfer', { exact: true }));
    if (await item.count() === 0) test.skip(true, 'This user may not create a stock transfer.');
    await item.first().click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    // Closed, not submitted: a transfer moves stock and posts a voucher.
    await page.keyboard.press('Escape');
    const close = dialog.getByRole('button', { name: /Cancel|Close/ });
    if (await dialog.isVisible() && await close.count()) await close.first().click();
    await expect(dialog).toBeHidden();
  });
});

/**
 * Responsiveness, asserted the same way at every viewport in the config.
 */
test.describe('Responsive', () => {
  test.beforeEach(async ({ page }) => openInventory(page));

  test('the page never scrolls sideways', async ({ page }) => {
    const overflows = await page.evaluate(() => {
      const doc = document.documentElement;
      return doc.scrollWidth > doc.clientWidth + 1;
    });
    expect(overflows).toBe(false);
  });

  test('no KPI label is cut off', async ({ page }) => {
    const clipped = await page.evaluate(() =>
      Array.from(document.querySelectorAll('.card .text-truncate'))
        .map((el) => ({ text: (el.innerText || '').trim(), clipped: el.scrollWidth > el.clientWidth + 2 }))
        .filter((row) => row.clipped && /^[A-Z][A-Z -]+$/.test(row.text))
        .map((row) => row.text));
    expect(clipped).toEqual([]);
  });

  test('no card is wider than the viewport', async ({ page }) => {
    const wide = await page.evaluate(() => {
      const width = document.documentElement.clientWidth;
      return Array.from(document.querySelectorAll('.card'))
        .filter((card) => card.getBoundingClientRect().right > width + 1)
        .length;
    });
    expect(wide).toBe(0);
  });
});
