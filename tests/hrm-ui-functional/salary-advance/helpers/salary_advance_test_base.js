/**
 * Salary Advance Test Base Helper (100% Mocked — Zero Backend / DB Dependency)
 *
 * Dual-architecture (Old Stable :3000 + New @/core :3001) shared fixtures and assertions
 * for all 8 Salary Advance sub-modules (+ Emergency Payout Reports).
 */

import {
  XSS_TEST_PAYLOAD,
  VALID_MOCK_JWT,
  READ_ONLY_MOCK_JWT,
  MOCK_BC_COMPANIES,
  MOCK_BC_EMPLOYEES,
  MOCK_BC_MODEL_HISTORY,
  MOCK_BC_RECORD_HISTORY,
  paginated,
  recordRequestHit,
  setupBusinessCompanyMockRoutes,
  createRestrictedBcContext,
  assertPageHeading,
  assertFiltersCollapsedByDefault,
  expandFiltersIfCollapsed,
  clickBcToolbarButton,
  clickDetailsAction,
  openRowActionsMenu,
  selectRowsPerPage,
  confirmActionModal,
  assertTableCardTitle,
  assertSingleVisibleTable,
  assertBcTableHeaders,
  getBcTableSearchInput,
  assertModalDismissesCleanly,
  assertModalKeyboardAccessibility,
  assertAuditHistoryModalControls,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertInvalidDetailIdResilience,
  assertMidSession401Resilience,
  assertXssSafe,
  RESPONSIVE_VIEWPORTS,
} from '../../business-company/helpers/business_company_test_base';

export {
  XSS_TEST_PAYLOAD,
  VALID_MOCK_JWT,
  READ_ONLY_MOCK_JWT,
  MOCK_BC_COMPANIES,
  MOCK_BC_EMPLOYEES,
  MOCK_BC_MODEL_HISTORY,
  MOCK_BC_RECORD_HISTORY,
  paginated,
  recordRequestHit,
  assertPageHeading,
  assertFiltersCollapsedByDefault,
  expandFiltersIfCollapsed,
  clickBcToolbarButton,
  clickDetailsAction,
  openRowActionsMenu,
  selectRowsPerPage,
  confirmActionModal,
  assertTableCardTitle,
  assertSingleVisibleTable,
  assertBcTableHeaders,
  getBcTableSearchInput,
  assertModalDismissesCleanly,
  assertModalKeyboardAccessibility,
  assertAuditHistoryModalControls,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertInvalidDetailIdResilience,
  assertMidSession401Resilience,
  assertXssSafe,
  RESPONSIVE_VIEWPORTS,
};

export const setupSalaryAdvanceMockRoutes = setupBusinessCompanyMockRoutes;
export const createRestrictedSalaryAdvanceContext = createRestrictedBcContext;

export const MOCK_ADVANCE_PAY_PERIODS = [
  { id: 701, period_name: 'December 2026', name: 'December 2026', start_date: '2026-12-01', end_date: '2026-12-31' },
];

export const MOCK_ADVANCE_PAYROLL_RUNS = [
  { id: 401, run_name: 'December 2026 Payroll', pay_period_name: 'December 2026', status: 'APPROVED' },
];

export const MOCK_SALARY_ADVANCES = [
  {
    id: 101,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    employee: 'TCL1001',
    employee_id: 'TCL1001',
    employee_name: 'Arif Rahman',
    employee_full_name: 'Arif Rahman',
    employee_details: { id: 'TCL1001', employee_id: 'TCL1001', employee_full_name: 'Arif Rahman', full_name: 'Arif Rahman', employee_first_name: 'Arif', employee_last_name: 'Rahman' },
    advance_amount: '25000.00',
    recovered_amount: '5000.00',
    remaining_amount: '20000.00',
    advance_date: '2026-12-05',
    recovery_start_period: 701,
    recovery_period_name: 'December 2026',
    recovery_installments: 1,
    reason: 'Medical family emergency',
    status: 'APPROVED',
    can_edit: true,
    can_delete: true,
    can_submit: true,
  },
];

export const MOCK_EARLY_PAYOUTS = [
  {
    id: 201,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    employee: 'TCL1001',
    employee_id: 'TCL1001',
    employee_name: 'Arif Rahman',
    employee_full_name: 'Arif Rahman',
    employee_details: { id: 'TCL1001', employee_id: 'TCL1001', employee_full_name: 'Arif Rahman', full_name: 'Arif Rahman', employee_first_name: 'Arif', employee_last_name: 'Rahman' },
    payroll_run: 401,
    payroll_run_name: 'December 2026 Payroll',
    pay_period_name: 'December 2026',
    payout_amount: '93000.00',
    reason: 'Urgent travel before bank holiday',
    requested_date: '2026-12-20',
    created_at: '2026-12-20T09:00:00Z',
    status: 'DRAFT',
    can_edit: true,
    can_delete: true,
    can_submit: true,
    can_mark_as_paid: false,
    can_export: true,
  },
];

export const MOCK_EMERGENCY_PAYOUTS = [
  {
    id: 301,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    employee: 'TCL1001',
    employee_id: 'TCL1001',
    employee_name: 'Arif Rahman',
    employee_full_name: 'Arif Rahman',
    employee_details: { id: 'TCL1001', employee_id: 'TCL1001', employee_full_name: 'Arif Rahman', full_name: 'Arif Rahman', employee_first_name: 'Arif', employee_last_name: 'Rahman' },
    pay_period: 701,
    pay_period_name: 'December 2026',
    amount: '15000.00',
    reason: 'Immediate medical expense',
    status: 'OPEN',
    next_action: 'START_ADVANCE',
    resolved_through: null,
    disbursement_date: '2026-12-18',
    created_at: '2026-12-18T11:00:00Z',
    can_edit: true,
    can_delete: true,
  },
];

export const MOCK_ADVANCE_REPORT_CATALOGUE = {
  groups: [
    {
      key: 'advances',
      label: 'Salary Advance Reports',
      icon: 'solar:hand-money-bold-duotone',
      description: 'Salary advance & emergency payout registers.',
      reports: [
        {
          slug: 'advance-register',
          group: 'advances',
          title: 'Salary Advance Register',
          subtitle: 'Register',
          description: 'Active and recovered salary advances summary.',
          icon: 'solar:hand-money-bold-duotone',
          orientation: 'landscape',
          filters: [],
        },
        {
          slug: 'emergency-payout-register',
          group: 'advances',
          title: 'Emergency Payout Register',
          subtitle: 'Emergency',
          description: 'Audit register of all emergency advance & early payouts.',
          icon: 'solar:shield-warning-bold-duotone',
          orientation: 'landscape',
          filters: [],
        },
      ],
    },
  ],
};

export const MOCK_ADVANCE_REPORT_PREVIEW = {
  file_name: 'advance_register.pdf',
  sub_title: 'Tanvir Constructions Limited — December 2026',
  page: 1,
  total_pages: 1,
  total_count: 1,
  page_size: 20,
  sections: [
    {
      kind: 'table',
      header: 'Salary Advance Register',
      columns: [
        { key: 'employee_id', label: 'Employee ID' },
        { key: 'employee_name', label: 'Employee Name' },
        { key: 'advance_amount', label: 'Advance Amount' },
        { key: 'status', label: 'Status' },
      ],
      rows: [
        { employee_id: 'TCL1001', employee_name: 'Arif Rahman', advance_amount: '25,000.00', status: 'APPROVED' },
      ],
      totals: { employee_id: 'Total', employee_name: '1 advance', advance_amount: '25,000.00', status: '' },
    },
  ],
};
