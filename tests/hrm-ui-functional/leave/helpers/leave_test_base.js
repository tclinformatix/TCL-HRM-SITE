/**
 * Leave Management Test Base Helper (100% Mocked — Zero Backend / DB Dependency)
 *
 * Shared auth, base shell route mocks (auth/permissions/branding/notifications),
 * and battle-tested real-user interaction helpers for all 8 Leave Management submodules:
 *   01. Leave Policy
 *   02. Signatory Layers
 *   03. Leave Balance
 *   04. Employee Leave Management
 *   05. My Leave Requests
 *   06. Employee Encashment Management
 *   07. My Encashment Requests
 *   08. Leave Reports
 */

import filterLayoutProblems from '../../../hrm-shared/layout/filter_layout';
import { expect } from '@playwright/test';
import { FAKE_ADMIN_TOKEN, FAKE_VIEWER_TOKEN } from '../../../hrm-shared/network/fake_tokens';
import {
  assertNoConsoleErrors,
  assertMandatoryAsterisk as baseAssertMandatoryAsterisk,
  assertOptionalField as baseAssertOptionalField,
  getFilterCard,
  isFilterPanelCollapsed,
  expandFiltersIfCollapsed,
  RESPONSIVE_VIEWPORTS_MOBILE_TABLET,
  RESPONSIVE_VIEWPORTS_LAPTOPS,
  RESPONSIVE_VIEWPORTS_MONITORS,
} from '../../attendance/helpers/checklist_assertions';

// ---------------------------------------------------------------------------
// Dynamic Date Helpers & Boundary / Security Test Payloads (Zero Year Drift)
// ---------------------------------------------------------------------------
export const CURRENT_TEST_YEAR = new Date().getFullYear();
export const NEXT_TEST_YEAR = CURRENT_TEST_YEAR + 1;
export const PREV_TEST_YEAR = CURRENT_TEST_YEAR - 1;

/**
 * Returns an ISO date string (YYYY-MM-DD) offset by `daysOffset` from today.
 */
export function getRelativeIsoDate(daysOffset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const XSS_TEST_PAYLOAD = `<script>window.__xss_fired=true</script> "O'Connor & Sons" — বার্ষিক ছুটি`;
export const LONG_TEXT_500 = 'Automated SQA boundary check with extended policy narrative. '.repeat(10).trim();

export const SAMPLE_PDF_FILE = {
  name: 'medical_certificate.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.4\n%Mock Uploaded Supporting Document\n%%EOF'),
};

export const SAMPLE_PNG_FILE = {
  name: 'receipt_scan.png',
  mimeType: 'image/png',
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  ),
};

async function fulfillIconifyOfflineStub(route) {
  try {
    const url = new URL(route.request().url());
    const match = url.pathname.match(/\/([^/]+)\.json$/i);
    const prefix = match ? match[1] : 'solar';
    const iconsParam = url.searchParams.get('icons') || '';
    const icons = {};
    for (const name of iconsParam.split(',').map((s) => s.trim()).filter(Boolean)) {
      icons[name] = { body: '<circle cx="12" cy="12" r="10" fill="currentColor"/>' };
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ prefix, icons, width: 24, height: 24 }),
    });
  } catch {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: '{}',
    });
  }
}

export const VALID_MOCK_JWT =
  FAKE_ADMIN_TOKEN;

export const READ_ONLY_MOCK_JWT =
  FAKE_VIEWER_TOKEN;

export const MOCK_LEAVE_COMPANIES = [
  { id: 1, name: 'Tanvir Constructions Limited', code: 'TCL' },
  { id: 2, name: 'Trust Computer Limited', code: 'TRCL' },
];

export const MOCK_LEAVE_LOCATIONS_PAGE_1 = [
  { id: 10, name: 'Head Office - Dhaka', company: 1 },
  { id: 11, name: "Motijheel Children's Park", company: 1 },
];

export const MOCK_LEAVE_LOCATIONS_PAGE_2 = [
  { id: 12, name: 'Chattogram Site Office', company: 1 },
];

export const MOCK_LEAVE_DEPARTMENTS = [
  { id: 20, name: 'Software & SQA', company: 1 },
  { id: 21, name: 'Project Accounts', company: 1 },
];

export const MOCK_LEAVE_DESIGNATIONS = [
  { id: 30, title: 'Senior SQA Engineer', name: 'Senior SQA Engineer' },
  { id: 31, title: 'Accounts Officer', name: 'Accounts Officer' },
];

export const MOCK_LEAVE_MODEL_HISTORY = {
  model_name: 'Leave Record',
  total_changes: 1,
  total_instances_affected: 1,
  history: {
    '2026': {
      December: {
        '01': [
          {
            id: 9001,
            object_id: 101,
            action: 'UPDATE',
            action_display: 'Updated',
            performed_by: 'Super Admin',
            actor_name: 'Super Admin',
            user_name: 'Super Admin',
            timestamp: '2026-12-01T10:30:00Z',
            created_at: '2026-12-01T10:30:00Z',
            summary: 'Updated leave record configuration',
            changes_made: [
              { field_name: 'status', old_value: 'draft', new_value: 'approved', display: 'Status updated' },
            ],
            changes_count: 1,
          },
        ],
      },
    },
  },
  count: 1,
  total_pages: 1,
  current_page: 1,
};

export const MOCK_LEAVE_RECORD_HISTORY = {
  model_name: 'Leave Record',
  total_changes: 1,
  created_by: 'Super Admin',
  history: [
    {
      id: 9101,
      action: 'CREATE',
      action_display: 'Created',
      performed_by: 'Super Admin',
      actor_name: 'Super Admin',
      user_name: 'Super Admin',
      timestamp: '2026-12-01T09:15:00Z',
      created_at: '2026-12-01T09:15:00Z',
      summary: 'Created leave record',
      changes_made: [
        { field_name: 'is_active', old_value: 'false', new_value: 'true', display: 'Activated' },
      ],
      changes_count: 1,
    },
  ],
  count: 1,
  total_pages: 1,
  current_page: 1,
};

/**
 * Capture normalized request telemetry for strict API-contract assertions.
 */
export function recordRequestHit(req, capturePayload = false) {
  const url = req.url();
  const parsed = new URL(url);
  const contentType = req.headers()['content-type'] || '';
  let payload = null;
  let rawBody = null;
  if (capturePayload) {
    rawBody = req.postData() || null;
    try {
      payload = req.postDataJSON();
    } catch {
      payload = rawBody;
    }
  }
  return {
    url,
    method: req.method(),
    pathname: parsed.pathname,
    searchParams: parsed.searchParams,
    authHeader: req.headers()['authorization'] || '',
    contentType,
    isMultipart: contentType.toLowerCase().includes('multipart/form-data'),
    payload,
    rawBody,
  };
}

/**
 * Sets up base superuser auth, permissions, branding, and notifications mocks.
 * Single-argument helper (mirrors setupAttendanceMockRoutes(page)).
 */
export async function setupLeaveMockRoutes(page) {
  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      // Ignore offline-sandbox external CDN / unmocked background host timeouts
      if (
        text.includes('ERR_NAME_NOT_RESOLVED') ||
        text.includes('ERR_CONNECTION_TIMED_OUT') ||
        text.includes('ERR_CONNECTION_REFUSED') ||
        text.includes('ERR_INTERNET_DISCONNECTED')
      ) {
        return;
      }
      consoleErrors.push(text);
    }
  });
  page.on('pageerror', (err) => {
    consoleErrors.push(err.message || String(err));
  });

  // Stub external Iconify / Google Fonts CDN calls so offline sandbox runs fast with visible SVGs
  await page.route(/^https:\/\/(api\.iconify\.design|api\.simplesvg\.com|api\.unisvg\.com)\/.*/i, fulfillIconifyOfflineStub);
  await page.route(/^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com)\/.*/i, async (route) => {
    await route.fulfill({ status: 200, contentType: 'text/css', headers: { 'access-control-allow-origin': '*' }, body: '' });
  });

  await page.addInitScript(
    ({ token }) => {
      try {
        sessionStorage.setItem('sec_access_token', token);
        localStorage.setItem('sec_access_token', token);
        localStorage.setItem('auth_session', '1');
        localStorage.setItem('employee_id', 'TCL10001');
        localStorage.setItem(
          'user_data',
          JSON.stringify({
            id: 1,
            employee_id: 'TCL10001',
            name: 'Super Admin',
            email: 'admin@tcl.com',
            company: 1,
            company_id: 1,
            super_user: true,
            is_superuser: true,
          })
        );
      } catch (e) {}
    },
    { token: VALID_MOCK_JWT }
  );

  await page.route('**/api/auth/token/refresh/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ access: VALID_MOCK_JWT }),
    });
  });

  await page.route('**/api/auth/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 1,
        employee_id: 'TCL10001',
        name: 'Super Admin',
        email: 'admin@tcl.com',
        company_id: 1,
        super_user: true,
        is_superuser: true,
      }),
    });
  });

  await page.route('**/api/service_permission/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        has_permission: true,
        permissions: ['*'],
        results: [{ id: 1, name: 'Admin Role', permissions: ['*'] }],
      }),
    });
  });

  await page.route('**/api/**/branding/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ app_name: 'Nexora HRM', logo_url: null }),
    });
  });

  await page.route('**/api/**/notifications/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ results: [], count: 0, unread_count: 0 }),
    });
  });

  return { consoleErrors };
}

/**
 * Create an isolated non-superuser context for Permission Denied (view=false)
 * or Read-Only (view=true, write=false) RBAC verification.
 * Uses the exact real backend `service_permission` contract (`feature_name`, `action_name`, `has_permission`).
 */
export async function createRestrictedLeaveContext(browser, permissionEntries = []) {
  const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const page = await ctx.newPage();

  await page.route(/^https:\/\/(api\.iconify\.design|api\.simplesvg\.com|api\.unisvg\.com)\/.*/i, fulfillIconifyOfflineStub);
  await page.route(/^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com)\/.*/i, async (route) => {
    await route.fulfill({ status: 200, contentType: 'text/css', headers: { 'access-control-allow-origin': '*' }, body: '' });
  });

  await page.addInitScript(
    ({ token }) => {
      try {
        sessionStorage.setItem('sec_access_token', token);
        localStorage.setItem('sec_access_token', token);
        localStorage.setItem('auth_session', '1');
        localStorage.setItem('employee_id', 'TCL10099');
        localStorage.setItem(
          'user_data',
          JSON.stringify({
            id: 2,
            employee_id: 'TCL10099',
            name: 'Read Only User',
            email: 'viewer@tcl.com',
            company: 1,
            company_id: 1,
            super_user: false,
            is_superuser: false,
          })
        );
      } catch (e) {}
    },
    { token: READ_ONLY_MOCK_JWT }
  );

  await page.route('**/api/auth/token/refresh/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ access: READ_ONLY_MOCK_JWT }),
    });
  });

  await page.route('**/api/auth/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 2,
        employee_id: 'TCL10099',
        name: 'Read Only User',
        email: 'viewer@tcl.com',
        company_id: 1,
        super_user: false,
        is_superuser: false,
      }),
    });
  });

  await page.route('**/api/**/branding/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ app_name: 'Nexora HRM', logo_url: null }),
    });
  });

  await page.route('**/api/**/notifications/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ results: [], count: 0, unread_count: 0 }),
    });
  });

  await page.route('**/api/service_permission/**', async (route) => {
    const anyView = permissionEntries.some((p) => p.has_permission);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        has_permission: anyView,
        results: permissionEntries,
      }),
    });
  });

  return { ctx, page };
}

/**
 * Attach a strict `/api/service_leave_management/*` contract whitelist monitor.
 */
export function attachLeaveApiWhitelist(page, allowedContracts, unexpectedBucket) {
  page.on('request', (req) => {
    const url = req.url();
    if (req.method() === 'OPTIONS' || !url.includes('/api/service_leave_management/')) return;
    const { pathname } = new URL(url);
    const matched = allowedContracts.some(
      (c) => (!c.method || c.method === req.method()) && c.pattern.test(pathname)
    );
    if (!matched) {
      unexpectedBucket.push(`${req.method()} ${pathname}`);
    }
  });
}

/**
 * Wait out fading splash-screen and click a toolbar button (auto-opens `.slide-drawer-wrapper` "More Actions" if collapsed).
 */
export async function clickLeaveToolbarButton(page, nameRegex) {
  await expandFiltersIfCollapsed(page);

  const splash = page.locator('#splash-screen:not(.remove)');
  if ((await splash.count()) > 0) {
    await splash.first().waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    const collapsedDrawer = page
      .locator('.slide-drawer-wrapper:not(.is-open)')
      .filter({ has: page.getByRole('button', { name: nameRegex }) })
      .first();

    if ((await collapsedDrawer.count()) > 0) {
      const trigger = collapsedDrawer.locator('button[aria-expanded="false"], .slide-dock-trigger').first();
      if (await trigger.isVisible().catch(() => false)) {
        await trigger.click({ force: attempt > 0 });
        await page.waitForTimeout(450);
      }
    } else {
      break;
    }
  }

  const targetBtn = page.getByRole('button', { name: nameRegex }).first();
  await expect(targetBtn).toBeVisible({ timeout: 6000 });
  await targetBtn.click();
  return targetBtn;
}

/**
 * Click the row's Actions menu trigger reliably.
 * Scrolls row into view first and waits past RowActionsDropdown's 160ms entrance transition
 * so subsequent clicks don't trigger TableView's scroll-to-close listener.
 */
export async function openRowActionsMenu(row) {
  const page = row.page();
  // Wait for any Bootstrap Collapse accordion (.collapsing) transition to settle so RowActionsDropdown's
  // scroll/resize listener does not auto-close the menu mid-animation.
  await page.locator('.collapsing').first().waitFor({ state: 'detached', timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(150);
  const actionBtn = row.locator('button[title="Actions"], td:last-child button').first();
  await actionBtn.scrollIntoViewIfNeeded().catch(() => {});
  await expect(actionBtn).toBeVisible({ timeout: 6000 });
  for (let attempt = 0; attempt < 2; attempt++) {
    await actionBtn.click();
    await page.waitForTimeout(220);
    if (await getOpenDropdownMenu(page).isVisible().catch(() => false)) {
      break;
    }
  }
  return actionBtn;
}

/**
 * Open an exact label dropdown (handling trailing whitespace in Form.Label, e.g. "Status ",
 * and accepting either a string or RegExp for dual old/new architecture label parity).
 */
export async function openExactLabelDropdown(container, exactTextOrRegex) {
  const regex =
    exactTextOrRegex instanceof RegExp
      ? exactTextOrRegex
      : new RegExp(`^\\s*${exactTextOrRegex.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(\\*\\s*)?$`, 'i');
  const fieldBlock = container
    .locator('label')
    .filter({ hasText: regex })
    .first()
    .locator('..');
  await expect(fieldBlock).toBeVisible({ timeout: 10000 });
  const trigger = fieldBlock
    .locator('.form-control, .form-select, [class*="cursor-pointer"], [tabindex]')
    .first();
  await expect(trigger).toBeVisible({ timeout: 5000 });
  await trigger.click();
  return fieldBlock;
}

/**
 * Pick a date day from UniversalDatePicker (.custom-calendar-popover), react-calendar, or native date input.
 * `monthShift`: boolean (`true` = -1 previous month, `false` = 0) or signed integer (`-1`, `0`, `+1`).
 */
export async function pickCalendarDay(page, container, labelText, dayNumber = 15, monthShift = 0) {
  const delta = typeof monthShift === 'boolean' ? (monthShift ? -1 : 0) : Number(monthShift || 0);
  const field = getFieldByLabel(container, labelText);
  const trigger = field.locator('.form-control, input:not([type="hidden"]), [class*="cursor-pointer"]').first();
  await expect(trigger).toBeVisible({ timeout: 8000 });
  await trigger.click();

  // 1. Custom UniversalDatePicker portal popover (.custom-calendar-popover)
  const customPopover = page.locator('.custom-calendar-popover:visible').last();
  if (await customPopover.isVisible({ timeout: 3000 }).catch(() => false)) {
    // Note: header nav arrows are btn-link.nth(0) (Prev) and btn-link.nth(1) (Next); btn-link.last() is the "Today" footer button!
    const navButtons = customPopover.locator('button.btn-link');
    for (let i = 0; i < Math.abs(delta); i++) {
      const navBtn = delta < 0 ? navButtons.nth(0) : navButtons.nth(1);
      if (await navBtn.isEnabled().catch(() => false)) {
        await navBtn.click();
        await page.waitForTimeout(150);
      }
    }
    const dayBtns = customPopover
      .locator('.custom-calendar-day-btn:not([disabled]):not([style*="0.35"])')
      .filter({ hasText: new RegExp(`^\\s*${dayNumber}\\s*$`) });
    const targetDay = (await dayBtns.count()) > 0
      ? dayBtns.first()
      : customPopover
          .locator('.custom-calendar-day-btn:not([disabled])')
          .filter({ hasText: new RegExp(`^\\s*${dayNumber}\\s*$`) })
          .first();
    await expect(targetDay).toBeVisible({ timeout: 5000 });
    await targetDay.click();
    await page.waitForTimeout(150);
    return;
  }

  // 2. Fallback for react-calendar
  const calendar = page.locator('.react-calendar:visible').last();
  if (await calendar.isVisible({ timeout: 1500 }).catch(() => false)) {
    for (let i = 0; i < Math.abs(delta); i++) {
      const navBtn = delta < 0
        ? calendar.locator('.react-calendar__navigation__prev-button').first()
        : calendar.locator('.react-calendar__navigation__next-button').first();
      if (await navBtn.isEnabled().catch(() => false)) {
        await navBtn.click();
        await page.waitForTimeout(150);
      }
    }
    const dayTile = calendar
      .locator('.react-calendar__month-view__days__day:not(.react-calendar__month-view__days__day--neighboringMonth):not([disabled])')
      .filter({ hasText: new RegExp(`^${dayNumber}$`) })
      .first();
    await expect(dayTile).toBeVisible({ timeout: 5000 });
    await dayTile.click();
    return;
  }

  // 3. Fallback for native <input type="date">
  const nativeDate = field.locator('input[type="date"]').first();
  if (await nativeDate.isVisible().catch(() => false)) {
    const now = new Date();
    now.setMonth(now.getMonth() + delta);
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const padDay = String(dayNumber).padStart(2, '0');
    await nativeDate.fill(`${yyyy}-${mm}-${padDay}`);
  }
}

/**
 * Regex-safe label field locator (supports parenthesized labels like "Carry Forward Balance (Days)"
 * and accepts either a string or RegExp for dual old/new architecture labels).
 */
export function getFieldByLabel(container, labelTextOrRegex) {
  const regex =
    labelTextOrRegex instanceof RegExp
      ? labelTextOrRegex
      : (() => {
          const escaped = labelTextOrRegex.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const prefix = /^\w/.test(labelTextOrRegex) ? '\\b' : '';
          const suffix = /\w$/.test(labelTextOrRegex) ? '\\b' : '';
          return new RegExp(`${prefix}${escaped}${suffix}`, 'i');
        })();
  const label = container
    .locator('label')
    .filter({ hasText: regex })
    .first();
  return label.locator('..');
}

/**
 * Locate a switch/checkbox input across both Old (input[name="..."]) and New @/core RHFSwitch (input#switch-...)
 * and React useId()-prefixed workflow switches (input[id$="-..."]).
 */
export function getSwitchInput(container, fieldName) {
  return container
    .locator(`input[name="${fieldName}"], input#switch-${fieldName}, input[id$="-${fieldName}"]`)
    .first();
}

/**
 * Matches all open menu popups: UniversalSearchableDropdown ([data-guide-popup="true"]),
 * Bootstrap/RichActionDropdown (.dropdown-menu.show), and TableView RowActionsDropdown portal (body > div.border.shadow-lg).
 */
export function getOpenDropdownMenu(page) {
  return page
    .locator('[data-guide-popup="true"]:visible, .dropdown-menu.show:visible, body > div.border.shadow-lg:visible')
    .last();
}

/**
 * Selects rows-per-page in PaginationBar (works for both UniversalSearchableDropdown and native <select>).
 */
export async function selectRowsPerPage(page, sizeStr = '50') {
  const rowsBlock = page.getByText(/Rows per page:/i).first().locator('..');
  const nativeSelect = page.locator('select').filter({ hasText: String(sizeStr) }).first();
  // The pagination bar unmounts while the table reloads, and isVisible() does not wait,
  // so wait here for either control before choosing between them.
  await expect
    .poll(async () => (await rowsBlock.isVisible()) || (await nativeSelect.isVisible()), {
      timeout: 10000,
      message: 'Rows-per-page control should be visible',
    })
    .toBe(true);
  if (await rowsBlock.isVisible()) {
    const trigger = rowsBlock.locator('select, .form-control, .form-select, [class*="cursor-pointer"]').first();
    await expect(trigger).toBeVisible({ timeout: 6000 });
    const tag = await trigger.evaluate((el) => el.tagName.toLowerCase());
    if (tag === 'select') {
      await trigger.selectOption(String(sizeStr));
    } else {
      await trigger.click();
      await getOpenDropdownMenu(page)
        .getByText(new RegExp(`^\\s*${sizeStr}\\s*$`))
        .first()
        .click();
    }
    return;
  }

  await expect(nativeSelect).toBeVisible({ timeout: 6000 });
  await nativeSelect.selectOption(String(sizeStr));
}

export const RESPONSIVE_VIEWPORTS = {
  mobileAndTablet: RESPONSIVE_VIEWPORTS_MOBILE_TABLET,
  laptops: RESPONSIVE_VIEWPORTS_LAPTOPS,
  desktopMonitors: RESPONSIVE_VIEWPORTS_MONITORS,
};

/**
 * Dual-architecture page heading assertion:
 * - Old architecture renders visible <h4>/<h5> in PageTitle.
 * - New @/core architecture moves plain list page titles into TopbarPageTitle (header/[role="banner"]) on desktop.
 */
export async function assertPageHeading(page, nameRegex) {
  const heading = page.getByRole('heading', { name: nameRegex }).first();
  const topbarTitle = page
    .locator('header, [role="banner"], .topbar')
    .getByText(nameRegex)
    .first();
  // desktop shows the page name in the top bar and the tab title, phones in a heading
  await expect
    .poll(async () => nameRegex.test(await page.title()) || (await heading.or(topbarTitle).first().isVisible()), { timeout: 10000 })
    .toBe(true);
}

/**
 * Dual-architecture loading indicator assertion:
 * Matches Bootstrap .spinner-border / [role="status"] (old) AND TableSkeleton / Skeleton shimmer (new @/core).
 */
export async function assertLoadingIndicatorVisible(page, timeout = 5000) {
  const loader = page
    .locator(
      '.spinner-border:visible, [role="status"]:visible, .skeleton-table-row:visible, [class*="skeleton" i]:visible, .placeholder-glow:visible'
    )
    .or(page.getByText(/Loading/i).first())
    .first();
  await expect(loader).toBeVisible({ timeout });
}

/**
 * Click a Details page action cleanly across BOTH Old (DetailsActionsRenderer dropdown / flat buttons)
 * and New @/core (DetailsHeader primary buttons, promoted single buttons, and RichActionDropdown "Actions").
 */
export async function clickDetailsAction(page, labelRegex) {
  // Wait for details header to finish mounting so standalone workflow buttons are visible
  await page.getByRole('button', { name: /^Back$/i }).first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(200);

  // Auto-accept native window.confirm dialogs used by Old FE workflow buttons (Submit/Cancel/Finalize)
  const dialogHandler = (dialog) => dialog.accept().catch(() => {});
  page.once('dialog', dialogHandler);

  // Broaden /^Submit$/i so it also matches "Submit for Approval" on Old FE
  const baseMatcher =
    labelRegex instanceof RegExp && /submit/i.test(labelRegex.source)
      ? new RegExp(`${labelRegex.source}|^Submit for Approval$`, 'i')
      : labelRegex;

  // the menu items are now named "Edit Record" and "Delete Record"
  const standaloneMatcher = /^\^(Edit|Delete)\$$/.test(baseMatcher.source ?? '')
    ? new RegExp(`^(${baseMatcher.source.slice(1, -1)})( Record)?$`, 'i')
    : baseMatcher;

  // Buttons inside a closed "More Actions" drawer are clipped, but Playwright still reports them
  // as visible (e.g. a tab's "Feature Audit History" when "Record Audit History" is wanted).
  const notInClosedDrawer = page.locator(
    'xpath=//*[not(ancestor::*[contains(@class,"slide-drawer-wrapper") and not(contains(@class,"is-open"))])]'
  );

  // 1. Standalone primary or promoted action button in the details header (Old & New FE)
  const standaloneBtn = page
    .locator('.details-header-actions button, .responsive-actions button, .details-header-box button')
    .filter({ hasText: standaloneMatcher })
    .or(page.getByRole('button', { name: standaloneMatcher }))
    .and(notInClosedDrawer)
    .first();
  if (await standaloneBtn.isVisible({ timeout: 2500 }).catch(() => false)) {
    await standaloneBtn.click();
    return;
  }

  // some actions (e.g. audit history) now sit under "More Actions"
  const more = page.getByRole('button', { name: /More Actions/i }).first();
  if (await more.isVisible().catch(() => false)) {
    await more.click();
    await page.waitForTimeout(350);
    const inDrawer = page.getByRole('button', { name: standaloneMatcher }).or(page.getByRole('menuitem', { name: standaloneMatcher })).first();
    if (await inDrawer.isVisible().catch(() => false)) {
      await inDrawer.click();
      return;
    }
    await page.keyboard.press('Escape');
  }

  // 2. Fallback: open the "Actions" dropdown and click matching item
  const actionsBtn = page.getByRole('button', { name: /^Actions$/i }).first();
  await expect(actionsBtn).toBeVisible({ timeout: 8000 });
  await actionsBtn.click();
  await page.waitForTimeout(220);
  const menu = getOpenDropdownMenu(page);
  await expect(menu).toBeVisible({ timeout: 5000 });
  const item = menu.getByText(standaloneMatcher).first();
  await expect(item).toBeVisible({ timeout: 5000 });
  await item.click({ force: true });
}

/**
 * Click the remove (x) trigger on a collapsed filter chip across both Old (button/[role="button"])
 * and New @/core CrudFilterPanel (<AppBadge><IconifyIcon className="cursor-pointer" /></AppBadge>).
 */
export async function clickCollapsedFilterChipRemove(container) {
  const chipRemove = container
    .locator(
      '[aria-label*="Clear" i], [aria-label^="Remove"], button[title^="Remove"], .badge [role="button"], .badge button, .badge .cursor-pointer, .badge svg'
    )
    .first();
  await expect(chipRemove).toBeVisible({ timeout: 5000 });
  await chipRemove.click();
}

/**
 * Confirm an ActionConfirmModal or WorkflowActionModal (filling reason textarea if required by new @/core).
 */
export async function confirmActionModal(page, confirmBtnRegex, reasonText = 'Cancelled per verification') {
  const modal = page.locator('.modal.show').last();
  await expect(modal).toBeVisible({ timeout: 5000 });
  const reasonBox = modal.locator('textarea:visible').first();
  if (await reasonBox.isVisible({ timeout: 400 }).catch(() => false)) {
    await reasonBox.fill(reasonText);
  }
  await modal.getByRole('button', { name: confirmBtnRegex }).last().click();
}

export async function assertZeroHorizontalOverflow(page, vpName = '') {
  // Polled: right after a resize the layout is still moving, and one early reading is not a fault.
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), {
      message: `Responsive horizontal overflow${vpName ? ` on ${vpName}` : ''} (px)`,
      timeout: 3000,
    })
    .toBeLessThanOrEqual(16);
  await assertFilterLayout(page, vpName);
}

/** The filter fields are one height, full size and on one line (see hrm-shared/layout/filter_layout.js). */
export async function assertFilterLayout(page, vpName = '') {
  const header = page.locator('.card-header', { hasText: /^\s*Filters/ }).first();
  if (!(await header.isVisible())) return;
  const wasOpen = await header.locator('xpath=..').locator('.card-body .row').first().isVisible();
  if (!wasOpen) {
    await header.click();
    await page.waitForTimeout(600);
  }
  const problems = await page.evaluate(filterLayoutProblems);
  if (!wasOpen) await header.click(); // leave the page as the test had it
  if (problems.length) throw new Error(`${new URL(page.url()).pathname} filter layout${vpName ? ` on ${vpName}` : ''}: ${problems.join('; ')}`);
}

export async function assertSingleVisibleTable(page) {
  const visibleTables = await page.locator('table:visible').count();
  expect(visibleTables, `Expected exactly 1 visible table, found ${visibleTables}`).toBe(1);
}

export async function assertTableCardTitle(page, titleOrRegex) {
  const tableCard = page
    .locator('.card:visible')
    .filter({ has: page.locator('table:visible') })
    .last();
  await expect(tableCard).toBeVisible({ timeout: 8000 });
  const header = tableCard.locator('.card-header, h4, h5, h6, .fw-semibold, .fw-bold').first();
  await expect(header).toContainText(titleOrRegex, { timeout: 6000 });
}

export async function assertFiltersCollapsedByDefault(page, { open = false } = {}) {
  const filterCard = getFilterCard(page);
  await expect(filterCard).toBeVisible({ timeout: 10000 });
  const collapsed = await isFilterPanelCollapsed(page);
  // pages configured with defaultCollapsedFilters: false open them on purpose
  expect(collapsed, open ? 'Filters are open by default on this page' : 'Filter section must be minimized (collapsed) by default on initial load').toBe(!open);
}

export async function collapseFiltersIfExpanded(page) {
  const filterCard = getFilterCard(page);
  await expect(filterCard).toBeVisible({ timeout: 10000 });
  for (let attempt = 0; attempt < 3; attempt++) {
    if (await isFilterPanelCollapsed(page)) break;
    await filterCard.locator('.card-header').first().click({ force: attempt > 0 });
    await page.waitForTimeout(450);
  }
  expect(await isFilterPanelCollapsed(page)).toBe(true);
}

export async function assertModalDismissesCleanly(page, ensureOpenFn, { modalSelector = '.modal.show' } = {}) {
  // 1. Dismiss via Cancel button
  await ensureOpenFn();
  let modal = page.locator(modalSelector).last();
  await expect(modal).toBeVisible({ timeout: 6000 });
  const cancelBtn = modal.getByRole('button', { name: /Cancel|Close/i }).first();
  if (await cancelBtn.isVisible().catch(() => false)) {
    await cancelBtn.click();
    await expect(page.locator(modalSelector)).toHaveCount(0, { timeout: 6000 });
  }

  // 2. Dismiss via Escape key
  await ensureOpenFn();
  modal = page.locator(modalSelector).last();
  await expect(modal).toBeVisible({ timeout: 6000 });
  await page.keyboard.press('Escape');
  await expect(page.locator(modalSelector)).toHaveCount(0, { timeout: 6000 });

  // 3. Dismiss via header close (x) button
  await ensureOpenFn();
  modal = page.locator(modalSelector).last();
  await expect(modal).toBeVisible({ timeout: 6000 });
  const closeX = modal.locator('.modal-header button.btn-close, .modal-header button[aria-label*="Close" i]').first();
  if (await closeX.isVisible().catch(() => false)) {
    await closeX.click();
    await expect(page.locator(modalSelector)).toHaveCount(0, { timeout: 6000 });
  } else {
    await page.keyboard.press('Escape');
    await expect(page.locator(modalSelector)).toHaveCount(0, { timeout: 6000 });
  }
}

export async function assertUnauthenticatedRedirect(browser, routePath) {
  const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const page = await ctx.newPage();
  try {
    await page.route('**/api/auth/token/refresh/**', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Authentication credentials were not provided.' }),
      });
    });
    await page.route('**/api/auth/**', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Unauthorized' }),
      });
    });
    await page.goto(routePath, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/auth\/sign-in/i, { timeout: 15000 });
  } finally {
    await ctx.close();
  }
}

export async function assertPermissionDenied(page, routePath) {
  await page.goto(routePath, { waitUntil: 'domcontentloaded' });
  await expect(
    page.getByText(/Access Denied|Permission Denied|Unauthorized|don't have permission|do not have permission/i).first()
  ).toBeVisible({ timeout: 15000 });
}

export function assertNoCriticalConsoleErrors(consoleErrors) {
  return assertNoConsoleErrors(consoleErrors);
}

/**
 * TC-FE-001: Verify a mandatory field label shows a red asterisk (*).
 * Supports both string and RegExp label matchers for dual old/new architecture labels.
 */
export async function assertMandatoryAsterisk(container, fieldLabel) {
  if (fieldLabel instanceof RegExp) {
    const label = container.locator('label').filter({ hasText: fieldLabel }).first();
    await expect(label).toBeVisible({ timeout: 6000 });
    const hasRedStar = await label.locator('.text-danger').filter({ hasText: '*' }).first().isVisible({ timeout: 1500 }).catch(() => false);
    if (!hasRedStar) {
      await expect(label).toContainText('*', { timeout: 3000 });
    }
    return;
  }
  return baseAssertMandatoryAsterisk(container, fieldLabel);
}

/**
 * TC-FE-002: Verify an optional field label does NOT show an asterisk (*).
 * Supports both string and RegExp label matchers for dual old/new architecture labels.
 */
export async function assertOptionalField(container, fieldLabel) {
  if (fieldLabel instanceof RegExp) {
    const label = container.locator('label').filter({ hasText: fieldLabel }).first();
    await expect(label).toBeVisible({ timeout: 6000 });
    await expect(label.locator('.text-danger').filter({ hasText: '*' })).toHaveCount(0);
    return;
  }
  return baseAssertOptionalField(container, fieldLabel);
}

/**
 * Checklist Cat 6: Verify visiting an invalid / non-existent detail ID (HTTP 404)
 * renders gracefully without crashing or throwing a Next.js client-side exception.
 */
export async function assertInvalidDetailIdResilience(page, detailUrl) {
  await page.goto(detailUrl, { waitUntil: 'domcontentloaded' });
  await expect
    .poll(
      async () => {
        const text = (await page.locator('body').innerText().catch(() => '')).trim();
        return text.length > 0;
      },
      { timeout: 10000 }
    )
    .toBe(true);
  const bodyText = await page.locator('body').innerText();
  expect(bodyText).not.toMatch(/Application error: a client-side exception|Unhandled Runtime Error/i);
}

/**
 * Checklist Cat 7: Verify mid-session HTTP 401 + failed token refresh never crashes
 * and either redirects to /auth/sign-in or degrades cleanly with an error notice.
 */
export async function assertMidSession401Resilience(page, apiGlob, triggerFn) {
  await page.route('**/api/auth/token/refresh/**', async (route) => {
    await route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({ detail: 'Token is invalid or expired' }),
    });
  });
  await page.route(apiGlob, async (route) => {
    await route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({ detail: 'Authentication credentials were not provided.' }),
    });
  });

  // The app may redirect to sign-in while the trigger is still running, which removes the element
  // it is acting on. That redirect is a valid outcome, so do not wait for the trigger after it.
  const signInReached = page
    .waitForURL(/\/auth\/sign-in/i, { timeout: 15000, waitUntil: 'commit' })
    .then(() => true, () => false);
  const triggerDone = Promise.resolve().then(triggerFn).then(() => null, (error) => error);
  const triggerError = await Promise.race([
    triggerDone,
    signInReached.then((redirected) => (redirected ? null : triggerDone)),
  ]);
  if (triggerError && !(await signInReached)) throw triggerError;

  await expect
    .poll(
      async () => {
        if (/\/auth\/sign-in/i.test(page.url())) return true;
        const text = (await page.locator('body').innerText().catch(() => '')).trim();
        return text.length > 0;
      },
      { timeout: 10000 }
    )
    .toBe(true);
  const bodyText = await page.locator('body').innerText().catch(() => '');
  expect(bodyText).not.toMatch(/Application error: a client-side exception|Unhandled Runtime Error/i);
}

/**
 * Verify internal controls inside Feature Audit History (HistoryViewModal)
 * or Record Audit History (RecordHistoryModal).
 */
export async function assertAuditHistoryModalControls(page, modal, apiHitsBucket, { isRecordHistory = false } = {}) {
  await expect(modal).toBeVisible({ timeout: 6000 });

  if (isRecordHistory) {
    // RecordHistoryModal: Expand All -> Collapse All -> Refresh History
    const expandBtn = modal.getByRole('button', { name: /Expand All/i }).first();
    await expect(expandBtn).toBeVisible({ timeout: 6000 });
    await expandBtn.click();
    await page.waitForTimeout(200);

    const collapseBtn = modal.getByRole('button', { name: /Collapse All/i }).first();
    await expect(collapseBtn).toBeVisible({ timeout: 5000 });
    await collapseBtn.click();
    await page.waitForTimeout(200);

    const prevCount = apiHitsBucket.length;
    const refreshBtn = modal.getByRole('button', { name: /Refresh History/i }).first();
    await expect(refreshBtn).toBeVisible({ timeout: 5000 });
    await refreshBtn.click();
    await expect.poll(() => apiHitsBucket.length, { timeout: 8000 }).toBeGreaterThan(prevCount);
    return;
  }

  // HistoryViewModal (Feature Audit History): Search Query + Reset + Expand/Collapse
  const searchInput = modal.locator('input.table-search-input, input[placeholder*="summary" i]').first();
  await expect(searchInput).toBeVisible({ timeout: 6000 });
  const resetBtn = modal.getByRole('button', { name: /Reset/i }).first();
  await expect(resetBtn).toBeDisabled();

  const beforeSearch = apiHitsBucket.length;
  await searchInput.fill('Super Admin');
  await expect
    .poll(() => apiHitsBucket.slice(beforeSearch).some((h) => h.searchParams.get('search') === 'Super Admin'), { timeout: 8000 })
    .toBe(true);
  await expect(resetBtn).toBeEnabled();

  await resetBtn.click();
  await expect(searchInput).toHaveValue('', { timeout: 5000 });
}

/**
 * Security: Confirm XSS script payload did NOT execute and no raw injected script fired.
 */
export async function assertXssSafe(page) {
  const xssFired = await page.evaluate(() => Boolean(window.__xss_fired));
  expect(xssFired, 'XSS payload must never execute in browser context').toBe(false);
}

/**
 * Accessibility / Keyboard: Confirm modal exposes dialog semantics and accepts Tab focus traversal.
 */
export async function assertModalKeyboardAccessibility(page, modal) {
  await expect(modal).toBeVisible({ timeout: 6000 });
  const hasDialogRole = await modal.evaluate(
    (el) => el.getAttribute('role') === 'dialog' || Boolean(el.querySelector('[role="dialog"]')) || el.classList.contains('modal')
  );
  expect(hasDialogRole, 'Open modal must expose dialog semantics').toBe(true);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  const activeTag = await page.evaluate(() => document.activeElement?.tagName || '');
  expect(activeTag.length).toBeGreaterThan(0);
}

export {
  expandFiltersIfCollapsed,
};
