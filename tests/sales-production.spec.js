/**
 * Sales, Production and Inter-company pages, end to end (read-only).
 *
 * Every list page must load, make no failing API call (4xx/5xx) and log no
 * console error. Pages a user is not granted are skipped, not failed: permission
 * gating is the point of the module. Nothing is created or submitted.
 */

const { test, expect } = require('./helpers/session');

const LISTS = [
  '/sales-management/customers',
  '/sales-management/customer-groups',
  '/sales-management/payment-terms',
  '/sales-management/price-lists',
  '/sales-management/quotations',
  '/sales-management/sales-orders',
  '/sales-management/deliveries',
  '/sales-management/sales-invoices',
  '/sales-management/collections',
  '/sales-management/receivables',
  '/sales-management/sales-returns',
  '/sales-management/credit-notes',
  '/sales-management/debit-notes',
  '/sales-management/write-offs',
  '/sales-management/revenue',
  '/sales-management/sales-reports',
  '/sales-management/intercompany',
  '/sales-management/sales-configuration',
  '/production-management/work-centers',
  '/production-management/routings',
  '/production-management/bom',
  '/production-management/production-orders',
  '/production-management/production-execution',
  '/production-management/production-costing',
  '/production-management/mrp',
  '/production-management/overhead-true-up',
  '/production-management/production-reports',
  '/production-management/production-configuration',
  '/dashboards/sales-analytics',
];

// Document lists whose first row links to a detail page.
const DETAIL_LISTS = {
  '/sales-management/quotations': /TCL-QTN-\d/,
  '/sales-management/sales-orders': /TCL-SO-\d/,
  '/sales-management/deliveries': /TCL-DN-\d/,
  '/sales-management/sales-invoices': /TCL-SI-\d/,
  '/production-management/production-orders': /TCL-PRO-\d/,
  '/production-management/bom': /TCL-BOM-\d/,
};

// Pages load nothing until a company is chosen; set E2E_COMPANY_ID to open them on one.
const COMPANY = process.env.E2E_COMPANY_ID ? `?company=${process.env.E2E_COMPANY_ID}` : '';
// Dashboards read ?company= as an HRM integer id, not the ERP company UUID, so they are opened bare.
const withCompany = (path) => (path.startsWith('/dashboards') ? path : `${path}${COMPANY}`);

/** Noise that is not a page defect (dev overlay, extensions, HMR). */
const IGNORED_CONSOLE = [/favicon/i, /\[HMR\]/i, /Download the React DevTools/i, /hydrat/i];

/** An expired session lands every page on sign-in, where "no errors" is meaningless: skip, don't pass. */
function requireSignedIn(page) {
  test.skip(
    page.url().includes('/auth/'),
    'Not signed in: run the setup project with a valid E2E_USERNAME / E2E_PASSWORD.',
  );
}

function watch(page) {
  const failures = [];
  const errors = [];
  page.on('response', (res) => {
    const url = res.url();
    if (url.includes('/api/') && res.status() >= 400 && ![401, 403].includes(res.status())) {
      failures.push(`${res.status()} ${url}`);
    }
  });
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    if (IGNORED_CONSOLE.some((re) => re.test(text))) return;
    // A refused permission is a 403 resource error, not a defect.
    if (/status of 40[13]/.test(text)) return;
    errors.push(text);
  });
  return { failures, errors };
}

for (const path of LISTS) {
  test(`list loads cleanly: ${path}`, async ({ page }) => {
    const seen = watch(page);
    await page.goto(withCompany(path));
    await page.waitForLoadState('networkidle');
    requireSignedIn(page);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
    expect(seen.failures, 'failing API calls').toEqual([]);
    expect(seen.errors, 'console errors').toEqual([]);
  });
}

for (const [path, numberPattern] of Object.entries(DETAIL_LISTS)) {
  test(`first record opens: ${path}`, async ({ page }) => {
    const seen = watch(page);
    await page.goto(withCompany(path));
    await page.waitForLoadState('networkidle');
    requireSignedIn(page);
    // The document number opens the record; skip when the list has none for this user/company.
    const number = page.getByText(numberPattern).first();
    // Rows render after the list call returns, which can be later than network idle.
    const appeared = await number.waitFor({ timeout: 8000 }).then(() => true, () => false);
    test.skip(!appeared, 'No record visible for this user/company.');
    await number.click();
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(new RegExp(`${path}/[^/]+`));
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
    expect(seen.failures, 'failing API calls').toEqual([]);
    expect(seen.errors, 'console errors').toEqual([]);
  });
}
