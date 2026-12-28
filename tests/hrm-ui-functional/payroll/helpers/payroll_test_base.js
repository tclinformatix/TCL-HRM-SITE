/**
 * Payroll Test Base Helper (100% Mocked — Zero Backend / DB Dependency)
 *
 * Dual-architecture (Old Stable :3000 + New @/core :3001) shared fixtures and assertions
 * for all 9 Payroll sub-modules.
 */

import {
  XSS_TEST_PAYLOAD,
  VALID_MOCK_JWT,
  READ_ONLY_MOCK_JWT,
  MOCK_BC_COMPANIES,
  MOCK_COMPANY_LOCATIONS,
  MOCK_DEPARTMENTS,
  MOCK_DESIGNATIONS,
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
  collapseFiltersIfExpanded,
  clickCollapsedFilterChipRemove,
  clickBcToolbarButton,
  clickDetailsAction,
  openRowActionsMenu,
  selectBcDropdownOption,
  closeAnyOpenModal,
  selectRowsPerPage,
  confirmActionModal,
  assertTableCardTitle,
  assertSingleVisibleTable,
  assertBcTableHeaders,
  getBcTableSearchInput,
  assertMandatoryAsterisk,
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
  MOCK_COMPANY_LOCATIONS,
  MOCK_DEPARTMENTS,
  MOCK_DESIGNATIONS,
  MOCK_BC_EMPLOYEES,
  MOCK_BC_MODEL_HISTORY,
  MOCK_BC_RECORD_HISTORY,
  paginated,
  recordRequestHit,
  assertPageHeading,
  assertFiltersCollapsedByDefault,
  expandFiltersIfCollapsed,
  collapseFiltersIfExpanded,
  clickCollapsedFilterChipRemove,
  clickBcToolbarButton,
  clickDetailsAction,
  openRowActionsMenu,
  selectBcDropdownOption,
  closeAnyOpenModal,
  selectRowsPerPage,
  confirmActionModal,
  assertTableCardTitle,
  assertSingleVisibleTable,
  assertBcTableHeaders,
  getBcTableSearchInput,
  assertMandatoryAsterisk,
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

export const setupPayrollMockRoutes = setupBusinessCompanyMockRoutes;
export const createRestrictedPayrollContext = createRestrictedBcContext;

export const MOCK_PAYROLL_SETTINGS = {
  id: 101,
  company: 1,
  company_name: 'Tanvir Constructions Limited',
  payroll_frequency: 'MONTHLY',
  currency: 'BDT',
  pay_period_start_day: 1,
  pay_period_end_day: 30,
  default_payment_date: 5,
  use_fixed_30_days: true,
  overtime_calculation_enabled: true,
  standard_working_hours_per_day: '8.00',
  overtime_multiplier: '1.50',
  tax_calculation_enabled: true,
  auto_calculate_tax: true,
  fiscal_start: '2026-07-01',
  fiscal_end: '2027-06-30',
  exemption_type: 'FIXED',
  exemption_amount: '350000.00',
  company_tax_percentage: '10.00',
  rebate_percentage: '15.00',
  allow_late_penalty: false,
  is_active: true,
};

export const MOCK_ATTENDANCE_PAY_RULES = [
  {
    id: 111,
    company: 1,
    status: 'ABSENT',
    status_display: 'Absent',
    scope_label: 'Company-wide',
    mode: 'PER_OCCURRENCE',
    mode_display: 'Per Occurrence',
    summary: '0% paid per absent day',
    pay_percentage: '0.00',
    occurrence_threshold: null,
    penalty_days: null,
    penalty_percentage: null,
    effective_from: '2026-01-01',
    effective_to: null,
    is_active: true,
  },
];

export const MOCK_PAY_PERIODS = [
  {
    id: 201,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    period_name: 'December 2026',
    name: 'December 2026',
    start_date: '2026-12-01',
    end_date: '2026-12-31',
    payment_date: '2027-01-05',
    status: 'OPEN',
    days_count: 31,
    can_delete: true,
  },
];

export const MOCK_PAYROLL_GROUPS = [
  {
    id: 301,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    name: 'HQ Monthly Staff',
    description: 'Corporate headquarters salaried employees',
    member_count: 42,
    employee_ids: ['TCL1001', 'TCL1002'],
    is_active: true,
  },
];

export const MOCK_PAYROLL_RUNS = [
  {
    id: 401,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    run_name: 'December 2026 Payroll',
    pay_period: 201,
    pay_period_name: 'December 2026',
    fiscal_start_year: 2026,
    fiscal_end_year: 2027,
    location_names: ['Corporate Headquarters'],
    locations: [{ id: 301, name: 'Corporate Headquarters' }],
    total_employees: 42,
    record_count: 42,
    paid_count: 10,
    total_gross_pay: '4200000.00',
    total_deductions: '350000.00',
    total_net_pay: '3850000.00',
    net_total: '3850000.00',
    outstanding_total: '2850000.00',
    status: 'APPROVED',
    approved_at: '2026-12-20T10:00:00Z',
    created_at: '2026-12-15T09:00:00Z',
    can_edit: true,
    can_delete: true,
  },
];

export const MOCK_PAYROLL_RECORDS = [
  {
    id: 501,
    payroll_run: 401,
    employee: 'TCL1001',
    employee_id: 'TCL1001',
    employee_name: 'Arif Rahman',
    employee_full_name: 'Arif Rahman',
    designation: 'Senior Software Engineer',
    department: 'Software Engineering',
    location: 'Corporate Headquarters',
    salary_location: 'Corporate Headquarters',
    bank_account: '1001-223344',
    base_salary: '95000.00',
    gross_salary: '105000.00',
    total_deductions: '12000.00',
    net_salary: '93000.00',
    paid_amount: '0.00',
    owed_amount: '93000.00',
    days_worked: 22,
    days_absent: 0,
    overtime_hours: '4.0',
    payment_status: 'UNPAID',
    status: 'UNPAID',
  },
];

export const MOCK_BANK_ADVICES = [
  {
    id: 601,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    reference_no: 'BA-2026-12-001',
    advice_date: '2026-12-28',
    bank_name: 'BRAC Bank PLC',
    branch_name: 'Gulshan Branch',
    location_names: ['Corporate Headquarters'],
    employee_count: 42,
    pay_period_name: 'December 2026',
    run_name: 'December 2026 Payroll',
    total_amount: '3850000.00',
    status: 'DRAFT',
    items: [
      { id: 1, employee_id: 'TCL1001', employee_name: 'Arif Rahman', designation: 'Senior Software Engineer', project: 'HQ', account_number: '1001-223344', amount: '93000.00' },
    ],
  },
];

export const MOCK_BANK_ADVICE_TEMPLATES = [
  {
    id: 651,
    company: 1,
    name: 'Standard Corporate Letter',
    is_default: true,
    blocks: [],
    updated_at: '2026-12-01T09:00:00Z',
  },
];

export const MOCK_TAX_BRACKETS = [
  {
    id: 701,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    bracket_name: 'Tier 1 Exemption',
    gender: 'MALE',
    min_amount: '0.00',
    max_amount: '350000.00',
    tax_rate: '0.00',
    effective_from: '2026-07-01',
    effective_to: '2027-06-30',
    is_active: true,
  },
];

export const MOCK_MANUAL_TAX = [
  {
    id: 801,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    employee: 'TCL1001',
    employee_id: 'TCL1001',
    employee_name: 'Arif Rahman',
    amount: '4500.00',
    created_at: '2026-12-01T09:00:00Z',
    updated_at: '2026-12-10T09:00:00Z',
  },
];

export const MOCK_PAYROLL_REPORT_CATALOGUE = {
  groups: [
    {
      key: 'payroll',
      label: 'Payroll Reports',
      icon: 'solar:document-text-bold-duotone',
      description: 'Monthly payroll registers and statutory summaries.',
      reports: [
        {
          slug: 'monthly-payroll-register',
          group: 'payroll',
          title: 'Monthly Payroll Register',
          subtitle: 'Register',
          description: 'Detailed monthly salary register per company and pay period.',
          icon: 'solar:document-text-bold-duotone',
          orientation: 'landscape',
          filters: [],
        },
      ],
    },
  ],
};

export const MOCK_PAYROLL_REPORT_PREVIEW = {
  file_name: 'monthly_payroll_register.pdf',
  sub_title: 'Tanvir Constructions Limited — December 2026',
  page: 1,
  total_pages: 1,
  total_count: 1,
  page_size: 20,
  sections: [
    {
      kind: 'table',
      header: 'Monthly Payroll Register',
      columns: [
        { key: 'employee_id', label: 'Employee ID' },
        { key: 'employee_name', label: 'Employee Name' },
        { key: 'gross_salary', label: 'Gross Salary' },
        { key: 'net_salary', label: 'Net Salary' },
      ],
      rows: [
        { employee_id: 'TCL1001', employee_name: 'Arif Rahman', gross_salary: '105,000.00', net_salary: '93,000.00' },
      ],
      totals: { employee_id: 'Total', employee_name: '1 employee', gross_salary: '105,000.00', net_salary: '93,000.00' },
    },
  ],
};
