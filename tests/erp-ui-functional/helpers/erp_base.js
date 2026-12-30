/**
 * Faked ERP for the screen tests. No ERP or HRM call leaves the browser:
 *   - HRM (sign-in, permissions, notifications) is faked as a super user
 *   - every ERP call is answered here with an empty list, and checked against the ERP's own routes
 *     (data/erp_operations.json, built by nexora-erp/tests/qa_tests/tools/api_inventory.py)
 */
const fs = require('fs');
const path = require('path');

const APP = path.resolve(__dirname, '../../../src/app/(admin)');

const MODULES = [
  'accounting', 'asset-management', 'erp-signatory', 'inventory-management', 'planning-forecasting',
  'procurement-management', 'production-management', 'project-management', 'requisition-management',
  'sales-management', 'vendor-management',
];

/** Every ERP page that needs no record id: its address. */
function erpPages() {
  const found = [];
  const walk = (dir, url) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (entry.name.startsWith('[') || entry.name.startsWith('_')) continue;
        walk(path.join(dir, entry.name), entry.name.startsWith('(') ? url : `${url}/${entry.name}`);
      } else if (/^page\.(jsx|tsx|js)$/.test(entry.name)) found.push(url);
    }
  };
  for (const module of MODULES) {
    const dir = path.join(APP, module);
    if (fs.existsSync(dir)) walk(dir, `/${module}`);
  }
  return found.sort();
}

const operations = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../data/erp_operations.json'), 'utf8'));
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const routes = operations.map((op) => ({
  method: op.method,
  pattern: new RegExp(`^${op.path.split(/\{(?:uuid)?\}/).map(escape).join('[^/]+')}$`),
}));
// `auth`, `audit` and the like exist in both backends: those stay with the HRM fakes
const hrmApps = require('../../hrm-shared/network/api-guard').loadOperations().apps;
const ERP_APPS = new Set(operations.map((op) => op.path.split('/')[2]).filter((app) => !hrmApps.has(app)));

const EMPTY_LIST = {
  results: [], data: [], count: 0, total_count: 0, total_pages: 0, current_page: 1, page_size: 10,
  pagination: { total_count: 0, total_pages: 0, current_page: 1, page_size: 10 },
};

/** Register after the HRM fakes. Returns what the screen asked of the ERP. */
async function fakeErp(page) {
  const seen = { calls: [], unknown: new Set(), errors: [] };
  page.on('pageerror', (error) => seen.errors.push(error.message));

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    const match = pathname.match(/^\/api\/([^/]+)\//);
    if (!match || !ERP_APPS.has(match[1])) return route.fallback();
    const full = pathname.endsWith('/') ? pathname : `${pathname}/`;
    const method = request.method();
    seen.calls.push({ method, path: full });
    if (method !== 'OPTIONS' && !routes.some((r) => r.method === method && r.pattern.test(full))) {
      seen.unknown.add(`${method} ${full}`);
    }
    const read = method === 'GET';
    return route.fulfill({
      status: read ? 200 : 400,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
      body: JSON.stringify(read ? EMPTY_LIST : { error: 'Faked: nothing is saved.' }),
    });
  });
  return seen;
}

module.exports = { erpPages, fakeErp };
