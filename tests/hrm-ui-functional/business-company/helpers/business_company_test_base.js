/**
 * Business & Company Test Base Helper (100% Mocked — Zero Backend / DB Dependency)
 *
 * Dual-architecture (Old Stable :3000 + New @/core :3001) shared auth, mock fixtures,
 * strict API contract mocks, dropdown/multiselect/modal helpers, and checklist assertions
 * for all 9 Business & Company sub-modules:
 *   01. Industry
 *   02. Company Group
 *   03. Company
 *   04. Company Location
 *   05. Company Department Type
 *   06. Company Department
 *   07. Designation
 *   08. Employee ID Settings
 *   09. Company Relationship
 */

import { expect } from '@playwright/test';
import {
  getFilterCard,
  isFilterPanelCollapsed,
} from '../../attendance/helpers/checklist_assertions';
import {
  XSS_TEST_PAYLOAD,
  LONG_TEXT_500,
  VALID_MOCK_JWT,
  READ_ONLY_MOCK_JWT,
  recordRequestHit as _leaveRecordRequestHit,
  setupLeaveMockRoutes,
  createRestrictedLeaveContext,
  openRowActionsMenu as _leaveOpenRowActionsMenu,
  openExactLabelDropdown,
  getSwitchInput,
  getOpenDropdownMenu,
  selectRowsPerPage,
  RESPONSIVE_VIEWPORTS as _LEAVE_RESPONSIVE_VIEWPORTS,
  assertLoadingIndicatorVisible,
  clickDetailsAction,
  confirmActionModal as _leaveConfirmActionModal,
  clickCollapsedFilterChipRemove as _leaveClickCollapsedFilterChipRemove,
  assertTableCardTitle,
  assertSingleVisibleTable as _leaveAssertSingleVisibleTable,
  assertZeroHorizontalOverflow,
  assertModalDismissesCleanly as _leaveAssertModalDismissesCleanly,
  assertUnauthenticatedRedirect,
  assertPermissionDenied as _leaveAssertPermissionDenied,
  assertNoCriticalConsoleErrors,
  assertMandatoryAsterisk,
  assertOptionalField,
  assertModalKeyboardAccessibility as _leaveAssertModalKeyboardAccessibility,
  assertXssSafe,
  assertInvalidDetailIdResilience,
  assertMidSession401Resilience as _leaveAssertMidSession401Resilience,
  assertAuditHistoryModalControls as _leaveAssertAuditHistoryModalControls,
  assertFiltersCollapsedByDefault,
  collapseFiltersIfExpanded,
} from '../../leave/helpers/leave_test_base';
import {
  getFieldByLabel as _offboardingGetFieldByLabel,
  assertPageHeading,
  expandFiltersIfCollapsed,
  closeAnyOpenModal,
  clickOffboardingToolbarButton,
} from '../../offboarding/helpers/offboarding_test_base';

export {
  XSS_TEST_PAYLOAD,
  LONG_TEXT_500,
  VALID_MOCK_JWT,
  READ_ONLY_MOCK_JWT,
  openExactLabelDropdown,
  getSwitchInput,
  getOpenDropdownMenu,
  selectRowsPerPage,
  assertLoadingIndicatorVisible,
  clickDetailsAction,
  assertTableCardTitle,
  assertZeroHorizontalOverflow,
  assertUnauthenticatedRedirect,
  assertNoCriticalConsoleErrors,
  assertMandatoryAsterisk,
  assertOptionalField,
  assertXssSafe,
  assertInvalidDetailIdResilience,
  assertFiltersCollapsedByDefault,
  collapseFiltersIfExpanded,
  assertPageHeading,
  expandFiltersIfCollapsed,
  closeAnyOpenModal,
};

const _normVp = (arr = []) => arr.map((v) => ({ ...v, name: v.name || v.label, label: v.label || v.name }));
const _mobileTabletAll = _normVp(_LEAVE_RESPONSIVE_VIEWPORTS?.mobileAndTablet || []);
const _laptopsAll = _normVp(_LEAVE_RESPONSIVE_VIEWPORTS?.laptops || []);
const _monitorsAll = _normVp(_LEAVE_RESPONSIVE_VIEWPORTS?.desktopMonitors || []);

export const RESPONSIVE_VIEWPORTS = {
  mobile: _mobileTabletAll.filter((v) => v.width < 600),
  tablet: _mobileTabletAll.filter((v) => v.width >= 600),
  mobileTablet: _mobileTabletAll,
  mobileAndTablet: _mobileTabletAll,
  laptop: _laptopsAll,
  laptops: _laptopsAll,
  desktop: _monitorsAll,
  monitors: _monitorsAll,
  desktopMonitors: _monitorsAll,
};

export async function assertSingleVisibleTable(page) {
  await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
  return _leaveAssertSingleVisibleTable(page);
}

export function getFieldByLabel(container, labelTextOrRegex) {
  const wrapper = _offboardingGetFieldByLabel(container, labelTextOrRegex);
  return wrapper.locator('input:not([type="hidden"]), textarea, select').first();
}

export async function openRowActionsMenu(pageOrRow, rowOrIdx = undefined) {
  let row;
  if (typeof rowOrIdx === 'number') {
    row = pageOrRow.locator('table:visible tbody tr').nth(rowOrIdx);
  } else if (rowOrIdx) {
    row = rowOrIdx;
  } else {
    row = pageOrRow;
  }
  await expect(row).toBeVisible({ timeout: 10000 });
  await _leaveOpenRowActionsMenu(row);
  const page = row.page();
  const menu = getOpenDropdownMenu(page);
  await expect(menu).toBeVisible({ timeout: 6000 });
  return menu;
}

export async function confirmActionModal(page, arg2 = /Delete|Confirm/i, reasonText = 'Confirmed via test') {
  if (arg2 && typeof arg2 === 'object' && !(arg2 instanceof RegExp)) {
    const modal = page.locator('.modal.show').last();
    const appeared = await modal.isVisible({ timeout: 2500 }).catch(() => false);
    if (!appeared) {
      // Old FE workflow buttons either fire directly or confirm via native window.confirm (already accepted)
      return;
    }
    if (arg2.confirm === false) {
      await modal.getByRole('button', { name: /Cancel|Close|No/i }).first().click();
      await expect(modal).toBeHidden({ timeout: 6000 });
      return;
    }
    const reasonBox = modal.locator('textarea:visible').first();
    if (await reasonBox.isVisible({ timeout: 300 }).catch(() => false)) {
      await reasonBox.fill(reasonText);
    }
    const confirmBtn = modal
      .locator('.modal-footer button.btn-danger, .modal-footer button.btn-primary, .modal-footer button.btn-success, .modal-footer button.btn-warning')
      .or(modal.getByRole('button', { name: /Delete|Confirm|Yes|Submit|Finalize|Cancel Request/i }))
      .last();
    await confirmBtn.click();
    return;
  }
  return _leaveConfirmActionModal(page, arg2, reasonText);
}

export async function assertModalDismissesCleanly(page, arg2, opts = {}) {
  if (typeof arg2 === 'function') {
    // If modal is already open before calling ensureOpenFn, close it first so backdrop doesn't block clicks
    if (await page.locator('.modal.show:visible').first().isVisible({ timeout: 250 }).catch(() => false)) {
      await closeAnyOpenModal(page);
    }
    return _leaveAssertModalDismissesCleanly(page, arg2, opts);
  }
  const modal = arg2 || page.locator('.modal.show').last();
  await expect(modal).toBeVisible({ timeout: 6000 });
  const cancelBtn = modal.getByRole('button', { name: /Cancel|Close/i }).first();
  if (await cancelBtn.isVisible().catch(() => false)) {
    await cancelBtn.click();
  } else {
    await page.keyboard.press('Escape');
  }
  await expect(modal).toBeHidden({ timeout: 6000 });
}

export async function assertModalKeyboardAccessibility(pageOrModal, maybeModal = null) {
  const modal = maybeModal || pageOrModal;
  const page = maybeModal ? pageOrModal : modal.page();
  return _leaveAssertModalKeyboardAccessibility(page, modal);
}

export async function assertAuditHistoryModalControls(page, modal = null, apiHitsBucket = null, opts = {}) {
  if (modal && apiHitsBucket) {
    return _leaveAssertAuditHistoryModalControls(page, modal, apiHitsBucket, opts);
  }
  const activeModal = modal || page.locator('.modal.show, .offcanvas.show, [role="dialog"]:visible').last();
  await expect(activeModal).toBeVisible({ timeout: 8000 });
  const searchInput = activeModal.locator('input.table-search-input, input[placeholder*="search" i], input[placeholder*="summary" i]').first();
  if (await searchInput.isVisible({ timeout: 4000 }).catch(() => false)) {
    await searchInput.fill('TCL10125');
    await page.waitForTimeout(300);
    const resetBtn = activeModal.getByRole('button', { name: /Reset/i }).first();
    if ((await resetBtn.count()) > 0 && (await resetBtn.isEnabled().catch(() => false))) {
      await resetBtn.click();
    }
  }
  await closeAnyOpenModal(page);
}

export async function assertPermissionDenied(page, routeOrForbiddenText) {
  if (typeof routeOrForbiddenText === 'string' && routeOrForbiddenText.startsWith('/')) {
    return _leaveAssertPermissionDenied(page, routeOrForbiddenText);
  }
  await expect(
    page.getByText(/Access Denied|Permission Denied|Unauthorized|don't have permission|do not have permission/i).first()
  ).toBeVisible({ timeout: 15000 });
  if (routeOrForbiddenText) {
    await expect(page.locator('body')).not.toContainText(routeOrForbiddenText);
  }
}

export async function assertMidSession401Resilience(page, arg2, arg3) {
  if (typeof arg3 === 'function') {
    return _leaveAssertMidSession401Resilience(page, arg2, arg3);
  }
  // Called as (page, routePath, apiGlob)
  return _leaveAssertMidSession401Resilience(page, arg3, async () => {
    await page.goto(arg2, { waitUntil: 'domcontentloaded' });
  });
}

export async function clickCollapsedFilterChipRemove(container, chipTextRegex = null) {
  if (chipTextRegex) {
    const matchingChip = container
      .locator('.badge:visible')
      .filter({ hasText: chipTextRegex })
      .first();
    if (await matchingChip.isVisible({ timeout: 3000 }).catch(() => false)) {
      const removeIcon = matchingChip
        .locator('[aria-label*="Clear" i], [aria-label^="Remove"], button, [role="button"], .cursor-pointer, svg')
        .last();
      if (await removeIcon.isVisible({ timeout: 2000 }).catch(() => false)) {
        await removeIcon.click();
        return;
      }
    }
  }
  return _leaveClickCollapsedFilterChipRemove(container);
}

export async function clickBcToolbarButton(page, nameRegex) {
  await page.locator('.modal:not(.show)').first().waitFor({ state: 'detached', timeout: 3000 }).catch(() => {});
  const splash = page.locator('#splash-screen:not(.remove)');
  if ((await splash.count()) > 0) {
    await splash.first().waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
  }

  // If Filters card exists and target button is not visible yet, expand Filters
  const quickBtn = page.getByRole('button', { name: nameRegex }).first();
  if (!(await quickBtn.isVisible({ timeout: 400 }).catch(() => false))) {
    const filterCard = getFilterCard(page);
    if (await filterCard.isVisible({ timeout: 600 }).catch(() => false)) {
      await expandFiltersIfCollapsed(page).catch(() => {});
    }
  }

  // Expand any collapsed SlideActionDrawer / "More Actions" button if target isn't directly clickable yet
  const initialCheck = page.getByRole('button', { name: nameRegex }).first();
  const moreBtnPre = page.getByRole('button', { name: /More Actions/i }).first();
  if (!(await initialCheck.isVisible({ timeout: 600 }).catch(() => false)) && (await moreBtnPre.isVisible({ timeout: 600 }).catch(() => false))) {
    await moreBtnPre.click();
    await page.waitForTimeout(450);
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    const collapsedDrawer = page
      .locator('.slide-drawer-wrapper:not(.is-open)')
      .filter({ has: page.getByRole('button', { name: nameRegex }) })
      .first();
    if ((await collapsedDrawer.count()) > 0) {
      const trigger = collapsedDrawer.locator('.slide-dock-trigger, button:has-text("More Actions")').first();
      if (await trigger.isVisible().catch(() => false)) {
        await trigger.click({ force: attempt > 0 });
        await page.waitForTimeout(450);
      }
    } else {
      break;
    }
  }

  const targetBtn = page.getByRole('button', { name: nameRegex }).first();
  await expect(targetBtn).toBeVisible({ timeout: 8000 });
  try {
    await targetBtn.click({ timeout: 4000 });
  } catch {
    // Fallback: open More Actions button if target was clipped inside drawer
    const moreBtn = page.getByRole('button', { name: /More Actions/i }).first();
    if (await moreBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
      await moreBtn.click({ force: true });
      await page.waitForTimeout(450);
    }
    await targetBtn.click({ force: true });
  }
  return targetBtn;
}

// ===========================================================================
// 1. Canonical Mock Datasets (All 9 Business & Company Sub-Modules)
// ===========================================================================

export const MOCK_BC_COMPANIES = [
  { id: 1, name: 'Tanvir Constructions Limited', short_name: 'TCL', employee_id_prefix: 'TCL' },
  { id: 2, name: 'Nexora Technologies Ltd', short_name: 'NXT', employee_id_prefix: 'NXT' },
];

export const MOCK_INDUSTRY_TYPES = {
  IT: 'Information Technology',
  Construction: 'Construction',
  Manufacturing: 'Manufacturing',
  Finance: 'Finance',
  Other: 'Other',
};

export const MOCK_INDUSTRIES = [
  {
    id: 101,
    name: 'Information Technology',
    industry_type: 'IT',
    description: 'Enterprise software, cloud services, and digital platforms.',
    created_at: '2026-01-10T09:00:00Z',
    updated_at: '2026-01-12T10:30:00Z',
  },
  {
    id: 102,
    name: 'Civil Construction',
    industry_type: 'Construction',
    description: 'Heavy infrastructure, roads, bridges, and industrial buildings.',
    created_at: '2026-01-15T11:00:00Z',
    updated_at: '2026-01-16T14:00:00Z',
  },
];

export const MOCK_COMPANY_GROUPS = [
  {
    id: 201,
    name: 'TCL Holdings Group',
    description: 'Parent industrial and technology conglomerate.',
    website: 'https://tclholdings.example.com',
    founded_date: '2010-05-15',
    headquarters_country: 'BD',
    headquarters_city: 'Dhaka',
    company_count: 2,
    companies: [
      { id: 1, name: 'Tanvir Constructions Limited' },
      { id: 2, name: 'Nexora Technologies Ltd' },
    ],
    logo_url: null,
    big_logo_url: null,
    small_logo_url: null,
    favicon_url: null,
    created_at: '2026-01-05T08:00:00Z',
    updated_at: '2026-02-01T10:00:00Z',
  },
  {
    id: 202,
    name: 'Nexora Global Ventures',
    description: 'Regional enterprise SaaS and consulting holdings.',
    website: 'https://nexoraglobal.example.com',
    founded_date: '2018-09-01',
    headquarters_country: 'SG',
    headquarters_city: 'Singapore',
    company_count: 0,
    companies: [],
    logo_url: null,
    big_logo_url: null,
    small_logo_url: null,
    favicon_url: null,
    created_at: '2026-01-12T08:00:00Z',
    updated_at: '2026-02-05T10:00:00Z',
  },
];

export const MOCK_COMPANY_TYPES = {
  LLC: 'Limited Liability Company',
  PLC: 'Public Limited Company',
  CORP: 'Corporation',
  SUBSIDIARY: 'Subsidiary',
};

export const MOCK_COMPANY_STATUSES = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
  SUSPENDED: 'Suspended',
  DISSOLVED: 'Dissolved',
};

export const MOCK_COMPANY_RECORDS = [
  {
    id: 1,
    name: 'Tanvir Constructions Limited',
    legal_name: 'Tanvir Constructions Limited',
    trading_name: 'TCL',
    short_name: 'TCL',
    employee_id_prefix: 'TCL',
    company_type: 'LLC',
    company_type_display: 'Limited Liability Company',
    company_group: 201,
    company_group_name: 'TCL Holdings Group',
    is_parent_company: true,
    registration_number: 'REG-BD-2010-001',
    tax_id: 'TIN-99001122',
    email: 'info@tcl.example.com',
    phone: '+8801711000001',
    website: 'https://tcl.example.com',
    address_line1: 'House 12, Road 5, Gulshan',
    address_line2: 'Level 8',
    city: 'Dhaka',
    state_province: 'Dhaka',
    postal_code: '1212',
    country: 'BD',
    full_address: 'House 12, Road 5, Gulshan, Dhaka, 1212, BD',
    tag_line: 'Building Tomorrow',
    description: 'Flagship construction and engineering enterprise.',
    mission_statement: 'Deliver resilient infrastructure.',
    vision_statement: 'Regional engineering excellence.',
    founded_date: '2010-05-15',
    industries: [102],
    industries_names: ['Civil Construction'],
    status: 'ACTIVE',
    status_display: 'Active',
    is_sister_concern: false,
    sister_companies: [],
    created_at: '2026-01-01T08:00:00Z',
    updated_at: '2026-02-10T10:00:00Z',
  },
  {
    id: 2,
    name: 'Nexora Technologies Ltd',
    legal_name: 'Nexora Technologies Limited',
    trading_name: 'Nexora',
    short_name: 'NXT',
    employee_id_prefix: 'NXT',
    company_type: 'CORP',
    company_type_display: 'Corporation',
    company_group: 201,
    company_group_name: 'TCL Holdings Group',
    is_parent_company: false,
    registration_number: 'REG-BD-2020-002',
    tax_id: 'TIN-88002233',
    email: 'hello@nexora.example.com',
    phone: '+8801711000002',
    website: 'https://nexora.example.com',
    address_line1: 'Plot 45, Banani',
    address_line2: '',
    city: 'Dhaka',
    state_province: 'Dhaka',
    postal_code: '1213',
    country: 'BD',
    full_address: 'Plot 45, Banani, Dhaka, 1213, BD',
    tag_line: 'Smart Enterprise HRM & ERP',
    description: 'Enterprise software engineering arm.',
    mission_statement: 'Automate enterprise operations.',
    vision_statement: 'Leading cloud ERP platform.',
    founded_date: '2020-03-01',
    industries: [101],
    industries_names: ['Information Technology'],
    status: 'ACTIVE',
    status_display: 'Active',
    is_sister_concern: true,
    sister_companies: [{ id: 1, name: 'Tanvir Constructions Limited' }],
    created_at: '2026-01-08T08:00:00Z',
    updated_at: '2026-02-12T10:00:00Z',
  },
];

export const MOCK_LOCATION_TYPES = {
  HQ: 'Headquarters',
  HO: 'Head Office',
  BRANCH: 'Branch Office',
  FACTORY: 'Factory',
  SITE: 'Project Site',
  WAREHOUSE: 'Warehouse',
};

export const MOCK_COMPANY_LOCATIONS = [
  {
    id: 301,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    location_code: 'COR-A1B2C3D4-1',
    name: 'Corporate Headquarters',
    short_name: 'HQ-DHK',
    location_type: 'HQ',
    location_type_display: 'Headquarters',
    location_id_prefix: '101',
    address_line1: 'House 12, Road 5, Gulshan',
    address_line2: 'Tower A',
    city: 'Dhaka',
    state_province: 'Dhaka',
    postal_code: '1212',
    country: 'BD',
    full_address: 'House 12, Road 5, Gulshan, Dhaka, 1212, BD',
    phone: '+8801711000101',
    email: 'hq@tcl.example.com',
    opening_date: '2015-01-01',
    is_active: true,
    created_at: '2026-01-10T09:00:00Z',
    updated_at: '2026-02-01T10:00:00Z',
  },
  {
    id: 302,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    location_code: 'CHA-E5F6G7H8-1',
    name: 'Chattogram Factory',
    short_name: 'FAC-CTG',
    location_type: 'FACTORY',
    location_type_display: 'Factory',
    location_id_prefix: '102',
    address_line1: 'CEPZ Industrial Zone, Sector 4',
    address_line2: '',
    city: 'Chattogram',
    state_province: 'Chattogram',
    postal_code: '4223',
    country: 'BD',
    full_address: 'CEPZ Industrial Zone, Sector 4, Chattogram, 4223, BD',
    phone: '+8801711000102',
    email: 'factory@tcl.example.com',
    opening_date: '2018-06-15',
    is_active: true,
    created_at: '2026-01-12T09:00:00Z',
    updated_at: '2026-02-02T10:00:00Z',
  },
];

export const MOCK_COMPANY2_LOCATIONS = [
  {
    ...MOCK_COMPANY_LOCATIONS[0],
    id: 303,
    company: 2,
    company_name: 'Nexora Technologies Ltd',
    location_code: 'NXT-99887766-2',
    name: 'Nexora Banani Hub',
    short_name: 'NXT-HQ',
  },
];

export const MOCK_DEPARTMENT_TYPES = [
  {
    id: 401,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    department_type: 'Technical',
    description: 'Software, IT infrastructure, and engineering functions.',
    created_at: '2026-01-10T09:00:00Z',
    updated_at: '2026-01-15T09:00:00Z',
  },
  {
    id: 402,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    department_type: 'Operations',
    description: 'Field operations, logistics, and supply chain functions.',
    created_at: '2026-01-11T09:00:00Z',
    updated_at: '2026-01-16T09:00:00Z',
  },
];

export const MOCK_COMPANY2_DEPT_TYPES = [
  {
    id: 403,
    company: 2,
    company_name: 'Nexora Technologies Ltd',
    department_type: 'Product Engineering',
    description: 'Core SaaS R&D teams.',
    created_at: '2026-01-14T09:00:00Z',
    updated_at: '2026-01-14T09:00:00Z',
  },
];

export const MOCK_DEPARTMENTS = [
  {
    id: 501,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    department_code: 'SOF-11223344-1-301',
    name: 'Software Engineering',
    department_id_prefix: '201',
    location: 301,
    location_name: 'Corporate Headquarters',
    parent_department: null,
    parent_department_name: null,
    department_type: [401],
    department_type_names: ['Technical'],
    description: 'Core application engineering and QA automation.',
    employee_count: 18,
    employees: [
      { id: 10, employee_id: 'TCL1001', full_name: 'Arif Rahman', designation_title: 'Senior Software Engineer' },
    ],
    created_at: '2026-01-15T10:00:00Z',
    updated_at: '2026-02-01T10:00:00Z',
  },
  {
    id: 502,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    department_code: 'HUM-55667788-1-301',
    name: 'Human Resources',
    department_id_prefix: '202',
    location: 301,
    location_name: 'Corporate Headquarters',
    parent_department: null,
    parent_department_name: null,
    department_type: [402],
    department_type_names: ['Operations'],
    description: 'People operations and compliance.',
    employee_count: 6,
    employees: [],
    created_at: '2026-01-16T10:00:00Z',
    updated_at: '2026-02-02T10:00:00Z',
  },
];

export const MOCK_COMPANY2_DEPARTMENTS = [
  {
    ...MOCK_DEPARTMENTS[0],
    id: 503,
    company: 2,
    company_name: 'Nexora Technologies Ltd',
    department_code: 'CLD-77889900-2-303',
    name: 'Cloud Platform',
    location: 303,
    location_name: 'Nexora Banani Hub',
  },
];

export const MOCK_DESIGNATIONS = [
  {
    id: 601,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    designation_code: 'SEN-AA11BB22-1',
    title: 'Senior Software Engineer',
    description: 'Leads full-stack feature development and code reviews.',
    designation_weight: 50,
    is_management: false,
    is_executive: false,
    employee_count: 8,
    employees: [
      { id: 10, employee_id: 'TCL1001', full_name: 'Arif Rahman', department_name: 'Software Engineering' },
    ],
    created_at: '2026-01-18T09:00:00Z',
    updated_at: '2026-02-01T09:00:00Z',
  },
  {
    id: 602,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    designation_code: 'ENG-CC33DD44-1',
    title: 'Engineering Manager',
    description: 'Oversees engineering delivery and technical strategy.',
    designation_weight: 80,
    is_management: true,
    is_executive: true,
    employee_count: 2,
    employees: [],
    created_at: '2026-01-19T09:00:00Z',
    updated_at: '2026-02-02T09:00:00Z',
  },
];

export const MOCK_COMPANY2_DESIGNATIONS = [
  {
    ...MOCK_DESIGNATIONS[0],
    id: 603,
    company: 2,
    company_name: 'Nexora Technologies Ltd',
    designation_code: 'ARC-EE55FF66-2',
    title: 'Principal Architect',
    designation_weight: 90,
    is_management: true,
    is_executive: false,
  },
];

export const MOCK_ID_FORMATS = {
  '{company_prefix}{location_prefix}{id_number}': 'Company + Location + Number',
  '{company_prefix}{location_prefix}{department_prefix}{id_number}': 'Company + Location + Dept + Number',
  '{company_prefix}{id_number}': 'Company + Number',
  '{company_prefix}-{location_prefix}-{id_number}': 'Company - Location - Number',
  '{id_number}': 'Number Only',
};

export const MOCK_PADDING_TYPES = { '0': 'Zero Padding (001, 002, 003)', none: 'No Padding (1, 2, 3)' };
export const MOCK_CASE_FORMATS = { upper: 'UPPERCASE', lower: 'lowercase', title: 'Title Case', original: 'Original Case' };

export const MOCK_EMP_ID_SETTINGS = [
  {
    id: 701,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    company_prefix: 'TCL',
    use_company_prefix: true,
    use_location_prefix: true,
    use_department_prefix: false,
    id_format: '{company_prefix}{location_prefix}{id_number}',
    id_format_display: 'Company + Location + Number',
    id_length: 4,
    padding_type: '0',
    padding_type_display: 'Zero Padding (001, 002, 003)',
    starting_number: 1,
    separator: '',
    case_format: 'upper',
    case_format_display: 'UPPERCASE',
    analyze_existing_ids: true,
    allow_duplicates: false,
    is_active: true,
    sample_preview: 'TCL1010001',
    locations_count: 2,
    departments_count: 2,
    combinations_preview: [
      { location_id: 301, location_name: 'Corporate Headquarters', sample_id: 'TCL1010001', next_number: 1 },
    ],
    created_at: '2026-01-20T09:00:00Z',
    updated_at: '2026-02-01T09:00:00Z',
  },
];

export const MOCK_COMPANY2_EMP_ID_SETTINGS = [
  {
    ...MOCK_EMP_ID_SETTINGS[0],
    id: 702,
    company: 2,
    company_name: 'Nexora Technologies Ltd',
    company_prefix: 'NXT',
    sample_preview: 'NXT1010001',
  },
];

export const MOCK_RELATIONSHIP_TYPES = {
  SUBSIDIARY: 'Subsidiary',
  SISTER: 'Sister Concern',
  PARTNER: 'Business Partner',
  VENDOR: 'Vendor',
  CLIENT: 'Client',
  COMPETITOR: 'Competitor',
  OTHER: 'Other',
};

export const MOCK_COMPANY_RELATIONSHIPS = [
  {
    id: 801,
    from_company: 1,
    from_company_name: 'Tanvir Constructions Limited',
    from_company_short_name: 'TCL',
    to_company: 2,
    to_company_name: 'Nexora Technologies Ltd',
    to_company_short_name: 'NXT',
    relationship_type: 'SUBSIDIARY',
    relationship_type_display: 'Subsidiary',
    ownership_percentage: '75.00',
    start_date: '2024-01-01',
    end_date: null,
    is_active: true,
    description: 'Majority technology subsidiary agreement.',
    created_at: '2026-01-22T09:00:00Z',
    updated_at: '2026-02-01T09:00:00Z',
  },
  {
    id: 802,
    from_company: 2,
    from_company_name: 'Nexora Technologies Ltd',
    from_company_short_name: 'NXT',
    to_company: 1,
    to_company_name: 'Tanvir Constructions Limited',
    to_company_short_name: 'TCL',
    relationship_type: 'PARTNER',
    relationship_type_display: 'Business Partner',
    ownership_percentage: null,
    start_date: '2022-01-01',
    end_date: '2025-12-31',
    is_active: false,
    description: 'Historical joint venture agreement.',
    created_at: '2026-01-23T09:00:00Z',
    updated_at: '2026-02-02T09:00:00Z',
  },
];

export const MOCK_RELATIONSHIP_HIERARCHY = {
  company: { id: 1, name: 'Tanvir Constructions Limited', short_name: 'TCL' },
  parent_companies: [],
  subsidiaries: [
    { id: 2, name: 'Nexora Technologies Ltd', short_name: 'NXT', ownership_percentage: '75.00' },
  ],
  sister_concerns: [],
};

export const MOCK_BC_EMPLOYEES = [
  { id: 10, employee_id: 'TCL1001', full_name: 'Arif Rahman', name: 'Arif Rahman', email: 'arif@tcl.example.com' },
  { id: 11, employee_id: 'TCL1002', full_name: 'Nadia Islam', name: 'Nadia Islam', email: 'nadia@tcl.example.com' },
];

export const MOCK_BC_MODEL_HISTORY = {
  model_name: 'BusinessCompany',
  model_type: 'business-company',
  total_changes: 1,
  total_instances_affected: 1,
  count: 1,
  total_pages: 1,
  current_page: 1,
  history: {
    '2026': {
      December: {
        '01': [
          {
            id: 9001,
            object_id: 101,
            timestamp: '2026-12-01T10:30:00Z',
            created_at: '2026-12-01T10:30:00Z',
            action: 'CREATE',
            action_type: 'CREATE',
            action_display: 'Created',
            performed_by: 'Super Admin',
            actor_name: 'Super Admin',
            user_name: 'Super Admin',
            description: 'Created record via UI',
            changes_count: 1,
            summary: 'Created business & company record',
            changes_made: [
              { field_name: 'name', old_value: null, new_value: 'Sample Record', display: 'Name created' },
            ],
          },
        ],
      },
    },
  },
};

export const MOCK_BC_RECORD_HISTORY = {
  model_name: 'BusinessCompany',
  record_id: 1,
  total_changes: 1,
  created_at: '2026-01-10T09:00:00Z',
  created_by: 'Super Admin',
  last_modified_at: '2026-02-01T10:00:00Z',
  last_modified_by: 'Super Admin',
  history: [
    {
      id: 9101,
      timestamp: '2026-02-01T10:00:00Z',
      created_at: '2026-02-01T10:00:00Z',
      action: 'UPDATE',
      action_type: 'UPDATE',
      action_display: 'Updated',
      performed_by: 'Super Admin',
      actor_name: 'Super Admin',
      user_name: 'Super Admin',
      description: 'Updated fields',
      changes_count: 1,
      summary: 'Updated description',
      changes_made: [
        { field_name: 'description', old_value: 'Old', new_value: 'New', display: 'Description updated' },
      ],
    },
  ],
};

export function paginated(results, count = results.length, page = 1, pageSize = 20) {
  return {
    count,
    total_pages: Math.max(1, Math.ceil(count / pageSize)),
    current_page: page,
    page_size: pageSize,
    next: page * pageSize < count ? `?page=${page + 1}` : null,
    previous: page > 1 ? `?page=${page - 1}` : null,
    results,
  };
}

// ===========================================================================
// 2. Shared Mock Route Setup & Restricted Context
// ===========================================================================

export function recordRequestHit(bucketOrReq, maybeReq = null) {
  const isBucket = Array.isArray(bucketOrReq);
  const req = isBucket ? maybeReq : bucketOrReq;
  const raw = _leaveRecordRequestHit(req, false);
  const plainParams = {};
  if (raw.searchParams && typeof raw.searchParams.entries === 'function') {
    for (const [k, v] of raw.searchParams.entries()) {
      plainParams[k] = v;
    }
  }
  const searchParamsCompat = Object.assign(plainParams, {
    get: (k) => raw.searchParams.get(k),
    has: (k) => raw.searchParams.has(k),
  });
  const hit = {
    ...raw,
    params: plainParams,
    searchParams: searchParamsCompat,
    urlSearchParams: raw.searchParams,
  };
  if (isBucket) {
    bucketOrReq.push(hit);
  }
  return hit;
}

export async function setupBusinessCompanyMockRoutes(page, options = {}) {
  const base = await setupLeaveMockRoutes(page);

  // Override permission-check endpoints cleanly if bcPermissions is passed
  if (options.bcPermissions) {
    await page.route('**/api/service_permission/**', async (route) => {
      const url = route.request().url();
      if (url.includes('bulk-check')) {
        let checks = [];
        try {
          const body = route.request().postDataJSON() || {};
          checks = body.checks || [];
        } catch (e) {}
        const results = checks.map((c) => {
          const feat = options.bcPermissions[c.feature_name];
          const allowed = feat ? Boolean(feat[c.action_name]) : false;
          return {
            feature: c.feature_name,
            feature_name: c.feature_name,
            action: c.action_name,
            action_name: c.action_name,
            company_id: c.company_id || null,
            has_permission: allowed,
          };
        });
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ user: 'EMP_TEST_001', results }),
        });
      }
      const entries = [];
      for (const [featName, actions] of Object.entries(options.bcPermissions)) {
        for (const [actionName, allowed] of Object.entries(actions || {})) {
          entries.push({ feature_name: featName, action_name: actionName, has_permission: Boolean(allowed) });
        }
      }
      const anyAllowed = entries.some((e) => e.has_permission);
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ has_permission: anyAllowed, results: entries }),
      });
    });
  }

  return base;
}

export async function createRestrictedBcContext(browser, bcPermissions = {}, extraRouteSetup = null) {
  const entries = [];
  for (const [featName, actions] of Object.entries(bcPermissions || {})) {
    for (const [actionName, allowed] of Object.entries(actions || {})) {
      entries.push({
        feature: featName,
        feature_name: featName,
        action: actionName,
        action_name: actionName,
        has_permission: Boolean(allowed),
      });
    }
  }
  const { ctx, page: restrictedPage } = await createRestrictedLeaveContext(browser, entries);

  await restrictedPage.route('**/api/service_permission/**', async (route) => {
    const url = route.request().url();
    if (url.includes('bulk-check')) {
      let checks = [];
      try {
        const body = route.request().postDataJSON() || {};
        checks = body.checks || [];
      } catch (e) {}
      const results = checks.map((c) => {
        const feat = bcPermissions[c.feature_name];
        const allowed = feat ? Boolean(feat[c.action_name]) : false;
        return {
          feature: c.feature_name,
          feature_name: c.feature_name,
          action: c.action_name,
          action_name: c.action_name,
          company_id: c.company_id || null,
          has_permission: allowed,
        };
      });
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ user: 'TCL10099', results }),
      });
    }
    const anyAllowed = entries.some((e) => e.has_permission);
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ has_permission: anyAllowed, results: entries }),
    });
  });

  if (typeof extraRouteSetup === 'function') {
    await extraRouteSetup(restrictedPage);
  }
  return { context: ctx, page: restrictedPage };
}

// ===========================================================================
// 3. Dual-Architecture Modal & Dropdown Helpers (Old :3000 + New @/core :3001)
// ===========================================================================

export async function switchBcModalTab(modal, tabRegex) {
  const tab = modal.locator('button[role="tab"], .nav-link').filter({ hasText: tabRegex }).first();
  if ((await tab.count()) > 0 && (await tab.isVisible())) {
    const selected = await tab.getAttribute('aria-selected');
    const cls = (await tab.getAttribute('class')) || '';
    if (selected === 'true' || cls.split(/\s+/).includes('active')) return;
    await tab.click();
    await modal.page().waitForTimeout(200);
  }
}

export async function selectBcDropdownOption(page, scope, labelOrRegex, optionTextOrRegex) {
  const regex =
    labelOrRegex instanceof RegExp
      ? labelOrRegex
      : new RegExp(String(labelOrRegex).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const optRegex =
    optionTextOrRegex instanceof RegExp
      ? optionTextOrRegex
      : new RegExp(String(optionTextOrRegex).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

  const label = scope.locator('label').filter({ hasText: regex }).first();
  await expect(label).toBeVisible({ timeout: 10000 });

  const group = label.locator(
    "xpath=ancestor::div[contains(@class,'mb-') or contains(@class,'form-group') or contains(@class,'col') or contains(@class,'position-relative')][1]"
  );

  // 1. Native <select>
  const nativeSel = group.locator('select:visible').first();
  if ((await nativeSel.count()) > 0) {
    const opts = nativeSel.locator('option');
    const n = await opts.count();
    for (let i = 0; i < n; i++) {
      const txt = (await opts.nth(i).innerText()).trim();
      if (optRegex.test(txt)) {
        const val = await opts.nth(i).getAttribute('value');
        await nativeSel.selectOption(val ?? txt);
        return;
      }
    }
  }

  // Wait for splash-screen fade-out and ensure filter card is expanded if target lives inside it
  await page.locator('#splash-screen:not(.remove)').first().waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
  if (await isFilterPanelCollapsed(page).catch(() => false)) {
    const isModalScope = await scope.evaluate((el) => el.classList?.contains('modal') || Boolean(el.closest?.('.modal'))).catch(() => false);
    if (!isModalScope) {
      await expandFiltersIfCollapsed(page).catch(() => {});
    }
  }

  // 2. Custom UniversalSearchableDropdown (`div.form-control`) or RHFDropdown button/combobox
  const trigger = group
    .locator('div.form-control:visible, button:visible, [role="combobox"]:visible, .dropdown-toggle:visible')
    .first();
  await expect(trigger).toBeVisible({ timeout: 8000 });
  const currentText = ((await trigger.innerText()) || '').trim();
  if (optRegex.test(currentText)) return;

  await trigger.scrollIntoViewIfNeeded().catch(() => {});
  try {
    await trigger.click({ timeout: 4000 });
  } catch {
    await trigger.click({ force: true });
  }
  await page.waitForTimeout(250);

  const popup = page
    .locator('[data-guide-popup="true"]:visible, .dropdown-menu.show:visible, [role="listbox"]:visible')
    .last();
  if (await popup.isVisible({ timeout: 3000 }).catch(() => false)) {
    const option = popup
      .locator('button, .dropdown-item, [role="option"], li, div[style*="cursor: pointer"], div.cursor-pointer')
      .filter({ hasText: optRegex })
      .first();
    if ((await option.count()) > 0 && (await option.isVisible())) {
      await option.click();
    } else {
      const fallback = popup.getByText(optRegex).first();
      await expect(fallback).toBeVisible({ timeout: 6000 });
      await fallback.click();
    }
  } else {
    // Inline multi/searchable dropdown popover (without data-guide-popup)
    const inlineOpt = group
      .locator('button, .dropdown-item, [role="option"], label, div.cursor-pointer')
      .filter({ hasText: optRegex })
      .or(page.getByRole('button', { name: optRegex }))
      .first();
    await expect(inlineOpt).toBeVisible({ timeout: 6000 });
    await inlineOpt.click();
  }
  await page.waitForTimeout(200);
}

export async function selectBcMultiOption(page, scope, labelOrRegex, optionTextOrRegex) {
  const regex =
    labelOrRegex instanceof RegExp
      ? labelOrRegex
      : new RegExp(String(labelOrRegex).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const optRegex =
    optionTextOrRegex instanceof RegExp
      ? optionTextOrRegex
      : new RegExp(String(optionTextOrRegex).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

  // Old FE dropdown-style SearchableCheckboxList: closed until its box is clicked, and the
  // options are rendered in a portal (.dropdown-menu-box) outside the modal.
  const oldTrigger = scope
    .locator('.form-label')
    .filter({ hasText: regex })
    .first()
    .locator('xpath=ancestor::div[.//div[contains(@class,"searchable-checkbox-dropdown-wrapper")]][1]')
    .locator('.searchable-checkbox-dropdown-wrapper > div.form-control');
  if (await oldTrigger.waitFor({ state: 'visible', timeout: 3000 }).then(() => true, () => false)) {
    await oldTrigger.click();
    const menu = page.locator('.dropdown-menu-box:visible').last();
    await menu.getByText(optRegex).first().click({ timeout: 8000 });
    await scope.locator('.modal-title').first().click(); // click outside to close
    await expect(menu).toBeHidden();
    return;
  }

  // Direct checkbox item in SearchableCheckboxList (inline variant) — wait briefly for async utils load
  const directCheck = scope.locator('.form-check, label, li, .list-group-item, div.cursor-pointer').filter({ hasText: optRegex }).first();
  if (await directCheck.isVisible({ timeout: 3500 }).catch(() => false)) {
    await directCheck.click();
    await page.waitForTimeout(200);
    return;
  }
  const directText = scope.getByText(optRegex).first();
  if (await directText.isVisible({ timeout: 1000 }).catch(() => false)) {
    await directText.click();
    await page.waitForTimeout(200);
    return;
  }

  // Popover RHFMultiSelectDropdown (New FE)
  const label = scope.locator('label, div, span').filter({ hasText: regex }).first();
  const group = label.locator(
    "xpath=ancestor::div[contains(@class,'mb-') or contains(@class,'form-group') or contains(@class,'col')][1]"
  );
  const trigger = group
    .locator('div.form-control:visible, button:visible, [role="combobox"]:visible, .dropdown-toggle:visible')
    .first();
  await expect(trigger).toBeVisible({ timeout: 8000 });
  await trigger.click();
  await page.waitForTimeout(250);

  const popup = page
    .locator('[data-guide-popup="true"]:visible, .dropdown-menu.show:visible, [role="listbox"]:visible')
    .last();
  await expect(popup).toBeVisible({ timeout: 8000 });
  const opt = popup.getByText(optRegex).first();
  await expect(opt).toBeVisible({ timeout: 6000 });
  await opt.click();
  await page.waitForTimeout(200);
  // Dismiss popup cleanly
  const title = scope.locator('.modal-title').first();
  if ((await title.count()) > 0 && (await title.isVisible())) {
    await title.click();
    await page.waitForTimeout(150);
  }
}

export async function assertBcTableHeaders(page, expectedOld, expectedNew = expectedOld) {
  const table = page.locator('table:visible').first();
  await expect(table).toBeVisible({ timeout: 12000 });
  const ths = table.locator('thead th');
  const count = await ths.count();
  const actual = [];
  for (let i = 0; i < count; i++) {
    const txt = ((await ths.nth(i).innerText()) || '').replace(/\s+/g, ' ').trim();
    if (txt && txt !== '#' && txt.toLowerCase() !== 'actions' && txt.toLowerCase() !== 'action') {
      actual.push(txt);
    }
  }
  const norm = (arr) => arr.map((s) => s.trim().toLowerCase());
  const actualNorm = norm(actual);
  const matchesOld = JSON.stringify(actualNorm) === JSON.stringify(norm(expectedOld));
  const matchesNew = JSON.stringify(actualNorm) === JSON.stringify(norm(expectedNew));
  expect(
    matchesOld || matchesNew,
    `Table column headers mismatch.\n  Expected Old: ${JSON.stringify(expectedOld)}\n  Expected New: ${JSON.stringify(expectedNew)}\n  Actual:       ${JSON.stringify(actual)}`
  ).toBe(true);
}

export function getBcTableSearchInput(page) {
  return page
    .locator(
      'input.table-search-input:visible, .card input[placeholder*="Search" i]:visible, input[type="search"]:visible'
    )
    .first();
}
