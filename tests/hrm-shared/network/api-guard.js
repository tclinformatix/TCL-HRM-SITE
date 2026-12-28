/**
 * Keeps the faked-network UI tests honest.
 *
 *   1. No backend call leaves the browser. One that the test did not fake is answered here,
 *      so a run against staging can never read or change real data.
 *   2. Every backend call the screen makes must exist in the backend: method and path are compared with
 *      the inventory built from Django's URL configuration (tests/hrm-system-tests/tools/api_inventory.py).
 *      A faked test alone would keep passing after the backend renamed an endpoint.
 *
 * The specific mocks of a test are registered later than this catch-all, so Playwright tries them first.
 *
 * An unfaked GET is answered 200 `{}`; any other unfaked method is answered 501.
 */
const fs = require('fs');
const path = require('path');

const INVENTORY = path.resolve(__dirname, '../../../tests/hrm-system-tests/tests/api/data/operations.json');

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function loadOperations(file = INVENTORY) {
  const operations = JSON.parse(fs.readFileSync(file, 'utf8')).map((op) => ({
    method: op.method,
    pattern: new RegExp(`^${op.path.split(/\{(?:uuid)?\}/).map(escape).join('[^/]+')}$`),
  }));
  const apps = new Set(JSON.parse(fs.readFileSync(file, 'utf8')).map((op) => op.path.split('/')[2]));
  return { operations, apps };
}

let cached;
const inventory = () => (cached = cached || loadOperations());

/** `/api/x/` for a backend call, or null for anything else (pages, assets, the frontend's own routes). */
function backendPath(url) {
  const { pathname } = new URL(url);
  const match = pathname.match(/^\/api\/([^/]+)\//);
  if (!match || !inventory().apps.has(match[1])) return null;
  return pathname.endsWith('/') ? pathname : `${pathname}/`;
}

const exists = (method, pathname) =>
  inventory().operations.some((op) => op.method === method && op.pattern.test(pathname));

async function guardApi(page) {
  const guard = { calls: [], unmocked: new Set(), unknown: new Set() };

  page.on('request', (request) => {
    const pathname = backendPath(request.url());
    const method = request.method();
    if (!pathname || method === 'OPTIONS') return;
    let payload = null;
    try { payload = request.postDataJSON(); } catch { payload = request.postData(); }
    guard.calls.push({ method, path: pathname, payload });
    if (!exists(method, pathname)) guard.unknown.add(`${method} ${pathname}`);
  });

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const pathname = backendPath(request.url());
    if (!pathname) return route.fallback();
    guard.unmocked.add(`${request.method()} ${pathname}`);
    // A read gets an empty answer: an error status would log a console error and fail tests that
    // check for those. A save or delete is refused, so it cannot look successful.
    const read = request.method() === 'GET';
    return route.fulfill({
      status: read ? 200 : 501,
      contentType: 'application/json',
      body: JSON.stringify(read ? {} : { error: 'This call is not faked by the test.' }),
    });
  });

  return guard;
}

module.exports = { guardApi, loadOperations, backendPath, exists };
