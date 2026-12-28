/**
 * Loan Test Base Helper (100% Mocked — Zero Backend / DB Dependency)
 *
 * Dual-architecture (Old Stable :3000 + New @/core :3001) shared fixtures and assertions
 * for all 7 Loan sub-modules.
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

export const setupLoanMockRoutes = setupBusinessCompanyMockRoutes;
export const createRestrictedLoanContext = createRestrictedBcContext;

export const MOCK_LOAN_TYPES = [
  {
    id: 101,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    loan_code: 'LN-PERS-01',
    code: 'LN-PERS-01',
    loan_name: 'Personal Employee Loan',
    name: 'Personal Employee Loan',
    max_loan_calculation_type: 'FIXED',
    max_loan_amount: '500000.00',
    interest_rate: '5.00',
    interest_method: 'REDUCING',
    max_repayment_period: 24,
    repayment_type: 'MONTHLY',
    allow_multiple: false,
    is_active: true,
    description: 'Standard staff personal loan.',
  },
];

export const MOCK_LOANS = [
  {
    id: 201,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    employee: 'TCL1001',
    employee_id: 'TCL1001',
    employee_name: 'Arif Rahman',
    employee_full_name: 'Arif Rahman',
    employee_details: { id: 'TCL1001', employee_id: 'TCL1001', employee_full_name: 'Arif Rahman', full_name: 'Arif Rahman', employee_first_name: 'Arif', employee_last_name: 'Rahman' },
    loan_type: 101,
    loan_type_name: 'Personal Employee Loan',
    loan_type_code: 'LN-PERS-01',
    interest_rate: '5.00',
    loan_amount: '120000.00',
    total_amount: '126000.00',
    paid_amount: '20000.00',
    remaining_balance: '100000.00',
    installment_amount: '10000.00',
    total_installments: 12,
    loan_date: '2026-10-01',
    repayment_start_date: '2026-11-01',
    status: 'DISBURSED',
    can_edit: true,
    can_delete: true,
    can_submit: true,
    reason: 'Home renovation assistance',
  },
];

export const MOCK_LOAN_REPAYMENTS = [
  {
    id: 301,
    company: 1,
    loan: 201,
    employee_id: 'TCL1001',
    employee_name: 'Arif Rahman',
    employee_full_name: 'Arif Rahman',
    employee_details: { id: 'TCL1001', employee_id: 'TCL1001', employee_full_name: 'Arif Rahman', full_name: 'Arif Rahman' },
    loan_type_name: 'Personal Employee Loan',
    pay_period: 701,
    pay_period_name: 'December 2026',
    repayment_date: '2026-12-20',
    amount_paid: '100000.00',
    principal_amount: '100000.00',
    interest_amount: '0.00',
    total_loan_amount: '120000.00',
    status: 'FULLY_PAID',
  },
];

export const MOCK_LOAN_PAY_PERIODS = [
  { id: 701, period_name: 'December 2026', name: 'December 2026', start_date: '2026-12-01', end_date: '2026-12-31' },
];

export const MOCK_LOAN_REPORT_CATALOGUE = {
  groups: [
    {
      key: 'loans',
      label: 'Loan Reports',
      icon: 'solar:wallet-money-bold-duotone',
      description: 'Active and settled employee loan reports.',
      reports: [
        {
          slug: 'loan-portfolio-summary',
          group: 'loans',
          title: 'Loan Portfolio Summary',
          subtitle: 'Portfolio',
          description: 'Active and settled employee loans overview.',
          icon: 'solar:wallet-money-bold-duotone',
          orientation: 'landscape',
          filters: [],
        },
      ],
    },
  ],
};

export const MOCK_LOAN_REPORT_PREVIEW = {
  file_name: 'loan_portfolio_summary.pdf',
  sub_title: 'Tanvir Constructions Limited — As at 20 Dec 2026',
  page: 1,
  total_pages: 1,
  total_count: 1,
  page_size: 20,
  sections: [
    {
      kind: 'table',
      header: 'Loan Portfolio Summary',
      columns: [
        { key: 'employee_id', label: 'Employee ID' },
        { key: 'employee_name', label: 'Employee Name' },
        { key: 'loan_amount', label: 'Loan Amount' },
        { key: 'remaining_balance', label: 'Remaining Balance' },
      ],
      rows: [
        { employee_id: 'TCL1001', employee_name: 'Arif Rahman', loan_amount: '120,000.00', remaining_balance: '100,000.00' },
      ],
      totals: { employee_id: 'Total', employee_name: '1 loan', loan_amount: '120,000.00', remaining_balance: '100,000.00' },
    },
  ],
};
