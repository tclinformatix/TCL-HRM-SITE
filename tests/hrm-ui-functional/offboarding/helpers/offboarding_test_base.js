/**
 * Employee Offboarding Test Base Helper (100% Mocked — Zero Backend / DB Dependency)
 *
 * Dual-architecture (Old Stable Baseline :3000 + New @/core :3001) shared auth,
 * mock data fixtures, strict API contract whitelist, multipart FormData inspection,
 * Signatory Approval flow assertions, and battle-tested real-user helpers for all 5 submodules:
 *   01. Resignation Policy
 *   02. Termination Policy
 *   03. Employee Resignation Management
 *   04. My Resignation Requests
 *   05. Employee Termination Management
 */

import { expect } from '@playwright/test';
import {
  getFilterCard,
  isFilterPanelCollapsed,
} from '../../attendance/helpers/checklist_assertions';
import {
  CURRENT_TEST_YEAR,
  NEXT_TEST_YEAR,
  PREV_TEST_YEAR,
  getRelativeIsoDate,
  XSS_TEST_PAYLOAD,
  LONG_TEXT_500,
  SAMPLE_PDF_FILE,
  SAMPLE_PNG_FILE,
  VALID_MOCK_JWT,
  READ_ONLY_MOCK_JWT,
  recordRequestHit,
  setupLeaveMockRoutes,
  createRestrictedLeaveContext,
  clickLeaveToolbarButton,
  openRowActionsMenu,
  openExactLabelDropdown,
  pickCalendarDay,
  getSwitchInput,
  getOpenDropdownMenu,
  selectRowsPerPage,
  RESPONSIVE_VIEWPORTS,
  assertLoadingIndicatorVisible,
  clickDetailsAction,
  confirmActionModal,
  clickCollapsedFilterChipRemove,
  assertTableCardTitle,
  assertSingleVisibleTable,
  assertZeroHorizontalOverflow,
  assertModalDismissesCleanly,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertNoCriticalConsoleErrors,
  assertMandatoryAsterisk,
  assertOptionalField,
  assertModalKeyboardAccessibility,
  assertXssSafe,
  assertInvalidDetailIdResilience,
  assertMidSession401Resilience,
  assertAuditHistoryModalControls,
  assertFiltersCollapsedByDefault,
  collapseFiltersIfExpanded,
} from '../../leave/helpers/leave_test_base';

export {
  CURRENT_TEST_YEAR,
  NEXT_TEST_YEAR,
  PREV_TEST_YEAR,
  getRelativeIsoDate,
  XSS_TEST_PAYLOAD,
  LONG_TEXT_500,
  SAMPLE_PDF_FILE,
  SAMPLE_PNG_FILE,
  VALID_MOCK_JWT,
  READ_ONLY_MOCK_JWT,
  recordRequestHit,
  openRowActionsMenu,
  openExactLabelDropdown,
  pickCalendarDay,
  getSwitchInput,
  getOpenDropdownMenu,
  selectRowsPerPage,
  RESPONSIVE_VIEWPORTS,
  assertLoadingIndicatorVisible,
  clickDetailsAction,
  confirmActionModal,
  clickCollapsedFilterChipRemove,
  assertTableCardTitle,
  assertSingleVisibleTable,
  assertZeroHorizontalOverflow,
  assertModalDismissesCleanly,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertNoCriticalConsoleErrors,
  assertMandatoryAsterisk,
  assertOptionalField,
  assertModalKeyboardAccessibility,
  assertXssSafe,
  assertInvalidDetailIdResilience,
  assertMidSession401Resilience,
  assertAuditHistoryModalControls,
  assertFiltersCollapsedByDefault,
  collapseFiltersIfExpanded,
};

// ---------------------------------------------------------------------------
// Dual-Architecture Helper Overrides (Old Stable :3000 + New @/core :3001)
// ---------------------------------------------------------------------------

/**
 * Dual-architecture field locator supporting BOTH Old (`Form.Group > label + control`)
 * and New `@/core` `RHFTextarea` (`Form.Group > div.d-flex > label` + `textarea`).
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
  const label = container.locator('label').filter({ hasText: regex }).first();
  return label.locator(
    'xpath=ancestor::div[.//input or .//textarea or .//select or .//*[contains(@class,"form-control")]][1]'
  );
}

/**
 * Dual-architecture page heading assertion:
 * - Old Stable renders visible `<h4>`/`<h5>` in `PageTitle` (and Details header).
 * - New `@/core` renders `<h4>` on Details pages, while List pages place sub-navigation
 *   pills inside `<header>` (whose `.topbar-submenu-pill-label` spans may be collapsed/hidden
 *   while the visible `<a>` link and `<title>` reflect the active page).
 */
export async function assertPageHeading(page, nameRegex) {
  const visibleHeading = page
    .locator('h1:visible, h2:visible, h3:visible, h4:visible, h5:visible')
    .filter({ hasText: nameRegex })
    .first();
  const visibleTopbarLink = page
    .locator('header, [role="banner"], .topbar')
    .getByRole('link', { name: nameRegex })
    .first();
  const visibleTopbarHeading = page
    .locator('header h1:visible, header h2:visible, header h3:visible, header h4:visible, header h5:visible, .topbar-page-title:visible')
    .filter({ hasText: nameRegex })
    .first();

  // Wait for either visible heading/topbar link OR document.title match (for single-permission read-only users where New @/core hides sibling sub-nav pills)
  await expect
    .poll(
      async () => {
        if (await visibleHeading.isVisible().catch(() => false)) return true;
        if (await visibleTopbarHeading.isVisible().catch(() => false)) return true;
        if (await visibleTopbarLink.isVisible().catch(() => false)) return true;
        const docTitle = await page.title().catch(() => '');
        return nameRegex.test(docTitle);
      },
      { timeout: 15000, message: `Expected visible heading or page title matching ${nameRegex}` }
    )
    .toBe(true);
}

/**
 * Chip-safe filter expander: uses the canonical `isFilterPanelCollapsed(page)` check
 * (handles BOTH Old zero-height Collapse wrappers and New @/core CrudFilterPanel) and
 * clicks the "Filters" toggle text on the left side of `.card-header` so active filter
 * chips spanning the center of `.card-header` never swallow the toggle click.
 */
export async function expandFiltersIfCollapsed(page) {
  const filterCard = getFilterCard(page);
  await expect(filterCard).toBeVisible({ timeout: 10000 });

  // Wait for splash-screen overlay (both active and fading-out) to stop blocking pointer events
  await page.locator('#splash-screen:not(.remove)').first().waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(250);

  for (let attempt = 0; attempt < 4; attempt++) {
    const collapsed = await isFilterPanelCollapsed(page);
    const bodyBox = await filterCard.locator('.card-body').first().boundingBox().catch(() => null);
    if (!collapsed && bodyBox && bodyBox.height >= 24) return;

    const header = filterCard.locator('.card-header').first();
    const labelToggle = header.getByText(/^\s*Filters\b/i).first();
    if (await labelToggle.isVisible({ timeout: 800 }).catch(() => false)) {
      await labelToggle.click({ force: attempt > 0 });
    } else {
      await header.click({ position: { x: 24, y: 16 }, force: attempt > 0 });
    }
    await page.waitForTimeout(500);
  }
  expect(await isFilterPanelCollapsed(page), 'Filter panel should expand cleanly').toBe(false);
}

// ---------------------------------------------------------------------------
// Shared Offboarding Mock Entities & Payloads
// ---------------------------------------------------------------------------
export const MOCK_OFFBOARDING_COMPANIES = [
  { id: 1, name: 'Tanvir Constructions Limited', code: 'TCL' },
  { id: 2, name: 'Trust Computer Limited', code: 'TRCL' },
];

export const MOCK_OFFBOARDING_EMPLOYEES = [
  {
    id: 'TCL10011',
    employee_id: 'TCL10011',
    employee_first_name: 'Md.',
    employee_middle_name: 'Mahmudul',
    employee_last_name: 'Hasan',
    employee_full_name: 'Md. Mahmudul Hasan',
    name: 'Md. Mahmudul Hasan',
    employee_department_name: 'Software & SQA',
    employee_designation_name: 'Senior SQA Engineer',
    employee_designation__title: 'Senior SQA Engineer',
    department: 'Software & SQA',
    designation: 'Senior SQA Engineer',
    employee_status: 'Active',
  },
  {
    id: 'TCL10012',
    employee_id: 'TCL10012',
    employee_first_name: 'Farhana',
    employee_middle_name: '',
    employee_last_name: 'Yasmin',
    employee_full_name: 'Farhana Yasmin',
    name: 'Farhana Yasmin',
    employee_department_name: 'Project Accounts',
    employee_designation_name: 'Accounts Officer',
    employee_designation__title: 'Accounts Officer',
    department: 'Project Accounts',
    designation: 'Accounts Officer',
    employee_status: 'Active',
  },
  {
    id: 'TCL10013',
    employee_id: 'TCL10013',
    employee_first_name: 'Kamrul',
    employee_middle_name: '',
    employee_last_name: 'Islam',
    employee_full_name: 'Kamrul Islam',
    name: 'Kamrul Islam',
    employee_department_name: 'Project Operations',
    employee_designation_name: 'Site Engineer',
    employee_designation__title: 'Site Engineer',
    department: 'Project Operations',
    designation: 'Site Engineer',
    employee_status: 'Active',
  },
];

export const MOCK_RESIGNATION_POLICIES_LIST = [
  {
    id: 101,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    notice_period_name: 'Standard Notice Period',
    notice_period_days: 30,
    resignation_count: 4,
    description: 'Mandatory 30-day calendar notice period for confirmed employees.',
    created_at: '2026-01-10T08:00:00Z',
    updated_at: '2026-06-15T11:30:00Z',
  },
  {
    id: 102,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    notice_period_name: 'Payment in Lieu',
    notice_period_days: 0,
    resignation_count: 1,
    description: 'Immediate exit with salary compensation in lieu of notice.',
    created_at: '2026-02-12T09:00:00Z',
    updated_at: '2026-06-20T12:00:00Z',
  },
  {
    id: 103,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    notice_period_name: 'Probation Notice',
    notice_period_days: 15,
    resignation_count: 0,
    description: '',
    created_at: '2026-03-01T10:00:00Z',
    updated_at: '2026-03-01T10:00:00Z',
  },
];

export const MOCK_TERMINATION_POLICIES_LIST = [
  {
    id: 201,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    notice_period_name: 'Standard Termination',
    notice_period_days: 30,
    termination_count: 3,
    description: 'Standard 30-day termination notice policy for permanent staff.',
    created_at: '2026-01-15T08:30:00Z',
    updated_at: '2026-07-01T10:00:00Z',
  },
  {
    id: 202,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    notice_period_name: 'Immediate Dismissal',
    notice_period_days: 0,
    termination_count: 0,
    description: '',
    created_at: '2026-02-20T09:15:00Z',
    updated_at: '2026-02-20T09:15:00Z',
  },
];

export const MOCK_RESIGNATION_STATIC_UTILS = {
  companies: MOCK_OFFBOARDING_COMPANIES,
  resignation_reason: {
    better_opportunity: 'Better Career Opportunity',
    personal_reasons: 'Personal Reasons',
    relocation: 'Relocation',
    higher_studies: 'Higher Studies',
    other: 'Other',
  },
  status: {
    draft: 'Draft',
    submitted: 'Submitted',
    pending: 'Pending',
    approved: 'Approved',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
  },
  notice_period: {
    standard: 'Standard Notice Period',
    payment_in_lieu: 'Payment in Lieu',
  },
};

export const MOCK_TERMINATION_STATIC_UTILS = {
  companies: MOCK_OFFBOARDING_COMPANIES,
  termination_type: {
    termination_by_company: 'Termination by Company',
    mutual_agreement: 'Mutual Agreement',
    early_retirement: 'Early Retirement',
    voluntary_redundancy: 'Voluntary Redundancy',
  },
  termination_reason: {
    performance_issues: 'Performance Issues',
    misconduct: 'Misconduct',
    restructuring: 'Organizational Restructuring',
    other: 'Other',
  },
  initiated_by: {
    hr_department: 'HR Department',
    management: 'Management',
    department_head: 'Department Head',
  },
  status: {
    draft: 'Draft',
    submitted: 'Submitted',
    pending: 'Pending',
    approved: 'Approved',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
  },
};

export const MOCK_OFFBOARDING_MODEL_HISTORY = {
  model_name: 'Offboarding Record',
  total_changes: 1,
  total_instances_affected: 1,
  history: {
    '2026': {
      December: {
        '01': [
          {
            id: 9501,
            object_id: 101,
            action: 'UPDATE',
            action_display: 'Updated',
            performed_by: 'Super Admin',
            actor_name: 'Super Admin',
            user_name: 'Super Admin',
            timestamp: '2026-12-01T10:30:00Z',
            created_at: '2026-12-01T10:30:00Z',
            summary: 'Updated offboarding record configuration',
            changes_made: [
              { field_name: 'status', old_value: 'draft', new_value: 'submitted', display: 'Status updated' },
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

export const MOCK_OFFBOARDING_RECORD_HISTORY = {
  model_name: 'Offboarding Record',
  total_changes: 1,
  created_by: 'Super Admin',
  history: [
    {
      id: 9601,
      action: 'CREATE',
      action_display: 'Created',
      performed_by: 'Super Admin',
      actor_name: 'Super Admin',
      user_name: 'Super Admin',
      timestamp: '2026-12-01T09:15:00Z',
      created_at: '2026-12-01T09:15:00Z',
      summary: 'Created offboarding record',
      changes_made: [
        { field_name: 'notice_period_days', old_value: '0', new_value: '30', display: 'Notice period set' },
      ],
      changes_count: 1,
    },
  ],
  count: 1,
  total_pages: 1,
  current_page: 1,
};

/**
 * Build a realistic HRM Signatory Approval payload matching `hasSignatoryData()`, `SignatoryCard`,
 * `LayerCard.normalizeEmployeeGroup()`, and `EmployeeRow` across both OLD and NEW frontends.
 */
export function buildMockSignatoryDetails({
  taskContentTypeId = 42,
  taskObjectId = 301,
  taskType = 'resignation',
  canApprove = true,
  canOverride = true,
  layer1Status = 'Pending',
} = {}) {
  return {
    success: true,
    task_content_type_id: taskContentTypeId,
    task_object_id: taskObjectId,
    task_type: taskType,
    can_override: canOverride,
    data: {
      '1': [
        {
          pk: 7701,
          status: layer1Status,
          layer_final_status: layer1Status,
          can_approve: canApprove,
          can_reject: canApprove,
          can_override_approve: canOverride,
          can_override_reject: canOverride,
          sequence_approver_informtion: {
            id: 'TCL10001',
            full_name: 'Super Admin',
            comments: '',
          },
          sequence_approver_information: {
            id: 'TCL10001',
            full_name: 'Super Admin',
            comments: '',
          },
        },
      ],
      '2': [
        {
          pk: 7702,
          status: 'Pending',
          layer_final_status: 'Pending',
          can_approve: false,
          can_reject: false,
          can_override_approve: canOverride,
          can_override_reject: canOverride,
          sequence_approver_informtion: {
            id: 'TCL10022',
            full_name: 'Rezaul Karim',
            comments: '',
          },
          sequence_approver_information: {
            id: 'TCL10022',
            full_name: 'Rezaul Karim',
            comments: '',
          },
        },
      ],
    },
  };
}

export const MOCK_SIGNATORY_HISTORY = {
  results: [
    {
      id: 8801,
      action: 'SUBMIT',
      status: 'Pending',
      performed_by: 'Super Admin',
      action_by: 'Super Admin',
      comments: 'Submitted for Layer 1 HR Manager review',
      created_at: '2026-12-01T10:00:00Z',
    },
  ],
};

/**
 * Sets up superuser auth, permissions, branding, notifications, and current employee profile mocks.
 */
export async function setupOffboardingMockRoutes(page) {
  const result = await setupLeaveMockRoutes(page);

  // Self-service modules in NEW (@/core) call /api/system_manager/common-properties/my-profile/
  await page.route('**/api/system_manager/common-properties/my-profile/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 1,
        employee_id: 'TCL10001',
        employee_full_name: 'Super Admin',
        company: { id: 1, name: 'Tanvir Constructions Limited' },
        company_id: 1,
        department: { id: 20, name: 'Software & SQA' },
        designation: { id: 30, title: 'Senior SQA Engineer' },
      }),
    });
  });

  return result;
}

/**
 * Create an isolated restricted-permission context for Permission Denied (view=false)
 * and Read-Only (view=true only) RBAC checks.
 */
export async function createRestrictedOffboardingContext(browser, permissionEntries = []) {
  const { ctx, page } = await createRestrictedLeaveContext(browser, permissionEntries);

  await page.route('**/api/system_manager/common-properties/my-profile/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 2,
        employee_id: 'TCL10099',
        employee_full_name: 'Read Only User',
        company: { id: 1, name: 'Tanvir Constructions Limited' },
        company_id: 1,
      }),
    });
  });

  return { ctx, page };
}

/**
 * Attach a strict API contract whitelist monitor for Employee Offboarding + Signatory endpoints.
 */
export function attachOffboardingApiWhitelist(page, allowedContracts, unexpectedBucket) {
  page.on('request', (req) => {
    const url = req.url();
    if (req.method() === 'OPTIONS') return;
    const isOffboardingApi =
      url.includes('/api/employee/employee/') ||
      url.includes('/api/signatory/');
    if (!isOffboardingApi) return;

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
 * Reliably close any visible Bootstrap modal (including after HTTP 400/500 error) and wait for it to detach.
 */
export async function closeAnyOpenModal(page) {
  await page.waitForTimeout(350);
  for (let attempt = 0; attempt < 3; attempt++) {
    const visibleModal = page.locator('.modal.show:visible').last();
    if (!(await visibleModal.isVisible({ timeout: 300 }).catch(() => false))) break;
    const cancelBtn = visibleModal.getByRole('button', { name: /^(Cancel|Close)$/i }).first();
    const closeX = visibleModal.locator('button.btn-close, [aria-label="Close"]').first();
    if (await cancelBtn.isVisible({ timeout: 300 }).catch(() => false)) {
      await cancelBtn.click({ force: true }).catch(() => {});
    } else if (await closeX.isVisible({ timeout: 300 }).catch(() => false)) {
      await closeX.click({ force: true }).catch(() => {});
    } else {
      await page.keyboard.press('Escape');
    }
    await page.waitForTimeout(350);
  }
  await page.locator('.modal').first().waitFor({ state: 'detached', timeout: 3000 }).catch(() => {});
}

/**
 * Toolbar button helper (handles fading Bootstrap modals, collapsed filters & SlideActionDrawer on both OLD and NEW).
 */
export async function clickOffboardingToolbarButton(page, nameRegex) {
  // Wait for any closing Bootstrap modal (`.modal` without `.show`) to finish fading & detaching
  await page.locator('.modal:not(.show)').first().waitFor({ state: 'detached', timeout: 3000 }).catch(() => {});
  return clickLeaveToolbarButton(page, nameRegex);
}

/**
 * Parse multipart/form-data rawBody string into { fields: Record<string, string>, files: Record<string, string> }
 * so tests can assert exact FormData field values and attached filenames without backend dependency.
 */
export function parseMultipartBody(rawBody) {
  const fields = {};
  const files = {};
  if (!rawBody || typeof rawBody !== 'string') return { fields, files };

  const parts = rawBody.split(/--[^\r\n]+/);
  for (const part of parts) {
    const headerEnd = part.indexOf('\r\n\r\n');
    if (headerEnd === -1) continue;
    const headerBlock = part.slice(0, headerEnd);
    const bodyValue = part.slice(headerEnd + 4).replace(/\r\n$/, '');
    const nameMatch = headerBlock.match(/name="([^"]+)"/i);
    if (!nameMatch) continue;
    const fieldName = nameMatch[1];
    const fileMatch = headerBlock.match(/filename="([^"]+)"/i);
    if (fileMatch) {
      files[fieldName] = fileMatch[1];
    } else {
      fields[fieldName] = bodyValue;
    }
  }
  return { fields, files };
}

/**
 * Reusable HRM Signatory Approval modal mock + end-to-end verification helper.
 * Registers routes for /api/signatory/{pk}/approve/, /reject/, /override-approve/, /override-reject/.
 */
export async function mockHrmSignatoryEndpoints(page, hits) {
  hits.sigApprove = [];
  hits.sigReject = [];
  hits.sigOverrideApprove = [];
  hits.sigOverrideReject = [];

  await page.route(/\/api\/signatory\/\d+\/approve\/?(\?.*)?$/, async (route) => {
    hits.sigApprove.push(recordRequestHit(route.request(), true));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ detail: 'Approved successfully.', status: 'approved' }),
    });
  });

  await page.route(/\/api\/signatory\/\d+\/reject\/?(\?.*)?$/, async (route) => {
    hits.sigReject.push(recordRequestHit(route.request(), true));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ detail: 'Rejected successfully.', status: 'rejected' }),
    });
  });

  await page.route(/\/api\/signatory\/override-approve\/?(\?.*)?$/, async (route) => {
    hits.sigOverrideApprove.push(recordRequestHit(route.request(), true));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ detail: 'Override approved successfully.' }),
    });
  });

  await page.route(/\/api\/signatory\/override-reject\/?(\?.*)?$/, async (route) => {
    hits.sigOverrideReject.push(recordRequestHit(route.request(), true));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ detail: 'Override rejected successfully.' }),
    });
  });
}

/**
 * Reusable HRM Signatory Approval modal end-to-end verifier across both OLD & NEW frontends.
 * Verifies:
 *   1. Signatory Approvals button opens multi-layer flow (Super Admin, Rezaul Karim, 0/2 layers).
 *   2. Reject blocks empty comment, then submits POST /api/signatory/{pk}/reject/ with comments.
 *   3. Approve submits POST /api/signatory/{pk}/approve/ with comments.
 *   4. Override Reject blocks empty comment, then submits POST /api/signatory/override-reject/.
 *   5. Override Approve submits POST /api/signatory/override-approve/.
 */
export async function exerciseSignatoryApprovalModal(
  page,
  hits,
  {
    expectedPk = 7701,
    expectedObjectId = '301',
    expectedTaskContentTypeId = '42',
    testAllActions = true,
  } = {}
) {
  const openSignatoryModal = async () => {
    await page.locator('.modal:not(.show)').first().waitFor({ state: 'detached', timeout: 3000 }).catch(() => {});
    const existing = page.locator('.modal.show:visible').filter({ hasText: /Signatory Approval/i }).first();
    let sigModal;
    if (await existing.isVisible({ timeout: 500 }).catch(() => false)) {
      sigModal = existing;
    } else {
      const sigBtn = page.getByRole('button', { name: /Signatory Approvals/i }).first();
      await expect(sigBtn).toBeVisible({ timeout: 8000 });
      await sigBtn.click();
      sigModal = page.locator('.modal.show:visible').filter({ hasText: /Signatory Approval/i }).first();
      await expect(sigModal).toBeVisible({ timeout: 6000 });
    }
    if (testAllActions) {
      const rejectBtn = sigModal.getByRole('button', { name: /^Reject$/i }).first();
      if (!(await rejectBtn.isVisible({ timeout: 400 }).catch(() => false))) {
        const layer1Header = sigModal.getByText(/Layer 1/i).first();
        if (await layer1Header.isVisible({ timeout: 2000 }).catch(() => false)) {
          await layer1Header.click();
          await page.waitForTimeout(300);
        }
      }
    }
    return sigModal;
  };

  let sigModal = await openSignatoryModal();
  await expect(sigModal).toContainText('Super Admin');
  await expect(sigModal).toContainText('Rezaul Karim');
  await expect(sigModal).toContainText(/0\/2\s*layers/i);

  if (!testAllActions) {
    await sigModal.locator('button.btn-close[aria-label="Close"]').first().click();
    await expect(page.locator('.modal.show:visible')).toHaveCount(0, { timeout: 5000 });
    return;
  }

  // 1. Reject — empty comment blocked, then succeeds with valid comment
  await sigModal.getByRole('button', { name: /^Reject$/i }).first().click();
  let confirmModal = page.locator('.modal.show:visible').last();
  await expect(confirmModal).toBeVisible({ timeout: 5000 });
  await confirmModal.getByRole('button', { name: /^Reject$/i }).last().click();
  await expect(confirmModal).toContainText(/comment is required/i, { timeout: 4000 });
  expect(hits.sigReject.length).toBe(0);

  await confirmModal.locator('input[type="text"], textarea').first().fill('Missing handover checklist');
  await confirmModal.getByRole('button', { name: /^Reject$/i }).last().click();
  await expect.poll(() => hits.sigReject.length, { timeout: 8000 }).toBe(1);
  expect(hits.sigReject[0].pathname).toContain(`/api/signatory/${expectedPk}/reject/`);
  expect(hits.sigReject[0].payload?.comments).toBe('Missing handover checklist');
  await page.waitForTimeout(300);

  // 2. Approve — optional comment succeeds
  sigModal = await openSignatoryModal();
  await sigModal.getByRole('button', { name: /^Approve$/i }).first().click();
  confirmModal = page.locator('.modal.show:visible').last();
  await expect(confirmModal).toBeVisible({ timeout: 5000 });
  await confirmModal.locator('input[type="text"], textarea').first().fill('Approved by HR Lead');
  await confirmModal.getByRole('button', { name: /^Approve$/i }).last().click();
  await expect.poll(() => hits.sigApprove.length, { timeout: 8000 }).toBe(1);
  expect(hits.sigApprove[0].pathname).toContain(`/api/signatory/${expectedPk}/approve/`);
  expect(hits.sigApprove[0].payload?.comments).toBe('Approved by HR Lead');
  await page.waitForTimeout(300);

  // 3. Override Reject — empty comment blocked, then succeeds
  sigModal = await openSignatoryModal();
  await sigModal.getByRole('button', { name: /^Override Reject$/i }).first().click();
  confirmModal = page.locator('.modal.show:visible').last();
  await expect(confirmModal).toBeVisible({ timeout: 5000 });
  await confirmModal.getByRole('button', { name: /^Override Reject$/i }).last().click();
  await expect(confirmModal).toContainText(/comment is required/i, { timeout: 4000 });
  expect(hits.sigOverrideReject.length).toBe(0);

  await confirmModal.locator('input[type="text"], textarea').first().fill('Executive hold on exit');
  await confirmModal.getByRole('button', { name: /^Override Reject$/i }).last().click();
  await expect.poll(() => hits.sigOverrideReject.length, { timeout: 8000 }).toBe(1);
  expect(String(hits.sigOverrideReject[0].payload?.task_content_type_id)).toBe(String(expectedTaskContentTypeId));
  expect(String(hits.sigOverrideReject[0].payload?.task_object_id)).toBe(String(expectedObjectId));
  expect(hits.sigOverrideReject[0].payload?.comments).toBe('Executive hold on exit');
  await page.waitForTimeout(300);

  // 4. Override Approve — succeeds
  sigModal = await openSignatoryModal();
  await sigModal.getByRole('button', { name: /^Override Approve$/i }).first().click();
  confirmModal = page.locator('.modal.show:visible').last();
  await expect(confirmModal).toBeVisible({ timeout: 5000 });
  await confirmModal.locator('input[type="text"], textarea').first().fill('Director expedited clearance');
  await confirmModal.getByRole('button', { name: /^Override Approve$/i }).last().click();
  await expect.poll(() => hits.sigOverrideApprove.length, { timeout: 8000 }).toBe(1);
  expect(String(hits.sigOverrideApprove[0].payload?.task_content_type_id)).toBe(String(expectedTaskContentTypeId));
  expect(String(hits.sigOverrideApprove[0].payload?.task_object_id)).toBe(String(expectedObjectId));
  expect(hits.sigOverrideApprove[0].payload?.comments).toBe('Director expedited clearance');
  await page.waitForTimeout(250);

  // Close if modal remained open (OLD keeps modal open after action; NEW closes it)
  const stillOpenClose = page.locator('.modal.show:visible button.btn-close[aria-label="Close"]').first();
  if (await stillOpenClose.isVisible({ timeout: 600 }).catch(() => false)) {
    await stillOpenClose.click();
  }
}

/**
 * Check whether an optional Filters card is present before expanding (NEW hides CrudFilterPanel when
 * only 1 company exists and filterKeys is empty, whereas OLD always renders it).
 */
export async function expandOffboardingFiltersIfPresent(page) {
  const filterHeader = page.locator('.card-header, .filter-bar, button').filter({ hasText: /^Filters\b/i }).first();
  if (await filterHeader.isVisible({ timeout: 2000 }).catch(() => false)) {
    await expandFiltersIfCollapsed(page);
    return true;
  }
  return false;
}
