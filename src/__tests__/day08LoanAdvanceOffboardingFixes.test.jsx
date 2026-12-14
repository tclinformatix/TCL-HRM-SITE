// @vitest-environment jsdom
import React, { act } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let mockSearchParamsString = '';
let cachedSearchParamsKey = '';
let cachedSearchParamsObj = new URLSearchParams('');
let mockFeaturePermissions = {
  loading: false,
  can: { view: true, disburse: false, export: false },
};

const getStableSearchParams = () => {
  if (cachedSearchParamsKey !== mockSearchParamsString) {
    cachedSearchParamsKey = mockSearchParamsString;
    cachedSearchParamsObj = new URLSearchParams(mockSearchParamsString);
  }
  return cachedSearchParamsObj;
};

const MOCK_ROUTER = { replace: vi.fn(), push: vi.fn(), back: vi.fn() };
const MOCK_PARAMS = { id: '42' };

vi.mock('next/navigation', () => ({
  useRouter: () => MOCK_ROUTER,
  usePathname: () => '/loan/loan-calculator',
  useParams: () => MOCK_PARAMS,
  useSearchParams: () => getStableSearchParams(),
}));

vi.mock('@/context/NavigationHistoryContext', () => ({
  useNavigationHistory: () => ({ goBack: vi.fn(), canGoBack: false, history: [] }),
}));

const STABLE_EMPTY_PERMS = {
  permissions: {},
  loading: false,
  hasPermission: () => false,
  isSuperUser: false,
};

const STABLE_PERMISSION_STORE = {
  isLoading: false,
  hasPermission: (_feat, action) => Boolean(mockFeaturePermissions.can?.[action]),
  getFeaturePermissions: () => mockFeaturePermissions.can,
};

vi.mock('@/context/PermissionsStore', () => ({
  useFeaturePermissions: () => mockFeaturePermissions,
  usePermissionStore: () => STABLE_PERMISSION_STORE,
  default: () => STABLE_PERMISSION_STORE,
}));

vi.mock('@/components/modals/HistoryViewModal', () => ({
  default: () => null,
}));

vi.mock('@/components/modals/RecordHistoryModal', () => ({
  default: () => null,
}));

vi.mock('@/components/accounting/DisbursementVouchersCard', () => ({
  default: ({ companyId, data }) => (
    <div
      data-testid="vouchers-card"
      data-company-id={companyId != null ? String(companyId) : ''}
      data-has-data={data ? 'yes' : 'no'}
    />
  ),
}));

vi.mock('@/components/accounting/DisburseModal', () => ({
  default: () => null,
}));

vi.mock('@/components/payroll/PayrollDisbursementModal', () => ({
  default: () => null,
}));

vi.mock('@/components/application-templates/DownloadApplicationButton', () => ({
  default: () => null,
}));

vi.mock('@/hooks/usePermissions', () => ({
  useBulkPagePermissions: vi.fn(() => ({
    permissions: {
      'loan-calculator': { view: true, calculate: true },
      'loan-management': { create: false },
    },
    loading: false,
    hasPermission: (feat, actName) =>
      feat === 'loan-calculator' && (actName === 'view' || actName === 'calculate'),
    isSuperUser: false,
  })),
  usePagePermissions: vi.fn(() => STABLE_EMPTY_PERMS),
}));

vi.mock('@/hooks/useCurrentEmployee', () => ({
  default: () => ({ companyId: 1 }),
}));

vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: ({ icon, className }) => <span data-icon={icon} className={className} />,
}));

vi.mock('@/components/ui/PageTitle', () => ({
  default: ({ title }) => <h1>{title}</h1>,
}));

vi.mock('@/components/ui/LoadingComponent', () => ({
  default: ({ message }) => <div>{message}</div>,
}));

vi.mock('@/components/guards/AccessDeniedView', () => ({
  default: ({ featureName }) => <div>Denied: {featureName}</div>,
}));

vi.mock('@/components/ui/FilterContainer', () => ({
  default: ({ children }) => <div>{children}</div>,
}));

const MOCK_LOAN_TYPE_OPTION = {
  value: '7',
  label: 'Personal Loan',
  raw: {
    id: 7,
    loan_name: 'Personal Loan',
    max_loan_calculation_type: 'FIXED',
    max_loan_amount: '50000.00',
    max_repayment_period_months: 12,
    interest_rate: 5,
  },
};

const onOptionResolvedCallLog = [];

vi.mock('@/components/form/GlobalDropdown', () => ({
  default: function MockGlobalDropdown({ type, options = [], value = '', onChange, onOptionResolved, name }) {
    const resolvedOptions =
      options.length > 0 ? options : type === 'loan_type' ? [MOCK_LOAN_TYPE_OPTION] : [];
    React.useEffect(() => {
      if (value && typeof onOptionResolved === 'function') {
        const match = resolvedOptions.find((o) => String(o.value) === String(value));
        if (match) {
          onOptionResolvedCallLog.push({ name, fn: onOptionResolved });
          onOptionResolved(match);
        }
      }
    }, [value, resolvedOptions, onOptionResolved, name]);
    return (
      <select
        data-testid={`dropdown-${name}`}
        value={value}
        onChange={(e) => {
          const opt = resolvedOptions.find((o) => String(o.value) === e.target.value) || null;
          onChange?.(e.target.value, opt);
        }}
      >
        <option value="">Select...</option>
        {resolvedOptions.map((opt, idx) => (
          <option key={opt.value ?? opt.id ?? idx} value={String(opt.value ?? opt.id ?? '')}>
            {opt.label ?? opt.name ?? ''}
          </option>
        ))}
      </select>
    );
  },
}));

vi.mock('@/services/dropdown/useDropdownSource', () => ({
  useDropdownSource: () => ({
    options: [
      {
        value: '7',
        label: 'Personal Loan',
        raw: {
          id: 7,
          loan_name: 'Personal Loan',
          max_loan_calculation_type: 'FIXED',
          max_loan_amount: '50000.00',
          max_repayment_period_months: 12,
          interest_rate: 5,
        },
      },
    ],
    hasMore: false,
    nextUrl: null,
    totalCount: 1,
    fetchOptions: null,
    isLoading: false,
    config: {},
  }),
}));

import { http } from '@/utils/httpClient';
import { CrudWorkspaceHub, applyServerErrors, extractErrorMessage, handleFormError } from '@/core';
import * as toastModule from '@/core/utils/toast';
import { buildRepaymentScheduleColumns } from '@/app/(admin)/loan/loan-management/tabs/repayment-schedule/config/table.config';
import { buildRecoveryScheduleColumns } from '@/app/(admin)/salary/salary-advance-management/hooks/useRecoveryScheduleTableConfig';
import { loanRepaymentApi } from '@/app/(admin)/loan/loan-repayments/utils/loanRepaymentApi';
import EditMyLoanModal from '@/app/(admin)/loan/my-loans/modals/EditMyLoanModal';
import { myResignationRequestSchema } from '@/app/(admin)/offboarding/my-resignation-requests/config/form.config';
import { resignationSchema } from '@/app/(admin)/offboarding/employee-resignation-management/config/form.config';
import EditMyResignationRequestModal from '@/app/(admin)/offboarding/my-resignation-requests/modals/EditMyResignationRequestModal';
import EditResignationModal from '@/app/(admin)/offboarding/employee-resignation-management/modals/EditResignationModal';
import { resignationApi } from '@/app/(admin)/offboarding/employee-resignation-management/utils/resignationApi';
import SalaryAdvanceDetailsPage from '@/app/(admin)/salary/salary-advance-management/[id]/page';
import { salaryAdvanceApi } from '@/app/(admin)/salary/salary-advance-management/utils/salaryAdvanceApi';
import { SALARY_ADVANCE_DETAIL_CONFIG } from '@/app/(admin)/salary/salary-advance-management/config/detail.config';
import LoanDetailsPage from '@/app/(admin)/loan/loan-management/[id]/page';
import { loanApi } from '@/app/(admin)/loan/loan-management/utils/loanApi';
import EmergencyRecordCards from '@/app/(admin)/salary/emergency-advance-payouts/components/EmergencyRecordCards';
import EditEmergencyAdvancePayoutModal from '@/app/(admin)/salary/emergency-advance-payouts/modals/EditEmergencyAdvancePayoutModal';
import { emergencyAdvancePayoutApi } from '@/app/(admin)/salary/emergency-advance-payouts/utils/emergencyAdvancePayoutApi';
import MyAdvancesPage from '@/app/(admin)/salary/my-advances/page';
import { myAdvanceApi } from '@/app/(admin)/salary/my-advances/utils/myAdvanceApi';
import useAdvanceHeadroom from '@/components/payroll/advance/useAdvanceHeadroom';
import EmployeeEarlyPayoutsPage from '@/app/(admin)/salary/employee-early-payouts/page';
import { earlyPayoutApi } from '@/app/(admin)/salary/employee-early-payouts/utils/earlyPayoutApi';

describe('Day 8 — Loan, Salary Advance & Offboarding TDD Regression Fixes', () => {
  let container;
  let root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
  });

  describe('1. Loan Repayment Schedule & Advance Recovery Schedule status badge columns preserve raw status for variant and icon', () => {
    it('renders Loan Repayment Schedule past/current/skipped/future rows with matching semantic variants and icons', () => {
      const cols = buildRepaymentScheduleColumns({ companyId: 1 });
      const statusCol = cols.find((c) => c.key === 'status');
      expect(statusCol).toBeDefined();

      const pastBadge = statusCol.render('past', { status: 'past' });
      expect(pastBadge.props.variant).toBe('success');
      expect(pastBadge.props.icon).toBe('solar:check-circle-bold');
      expect(pastBadge.props.children).toBe('Paid');

      const currentBadge = statusCol.render('current', { status: 'current' });
      expect(currentBadge.props.variant).toBe('info');
      expect(currentBadge.props.icon).toBe('solar:play-circle-bold');
      expect(currentBadge.props.children).toBe('Current');

      const skippedBadge = statusCol.render('skipped', { status: 'skipped' });
      expect(skippedBadge.props.variant).toBe('secondary');
      expect(skippedBadge.props.icon).toBe('solar:forbidden-circle-bold');
      expect(skippedBadge.props.children).toBe('Skipped');

      const futureBadge = statusCol.render('future', { status: 'future' });
      expect(futureBadge.props.variant).toBe('warning');
      expect(futureBadge.props.icon).toBe('solar:clock-circle-bold');
      expect(futureBadge.props.children).toBe('To Be Paid');
    });

    it('renders Salary Advance Recovery Schedule past/current/future rows with matching semantic variants and icons', () => {
      const cols = buildRecoveryScheduleColumns({ companyId: 1 });
      const statusCol = cols.find((c) => c.key === 'status');
      expect(statusCol).toBeDefined();

      const pastBadge = statusCol.render('past', { status: 'past' });
      expect(pastBadge.props.variant).toBe('success');
      expect(pastBadge.props.icon).toBe('solar:check-circle-bold');
      expect(pastBadge.props.children).toBe('Recovered');

      const currentBadge = statusCol.render('current', { status: 'current' });
      expect(currentBadge.props.variant).toBe('info');
      expect(currentBadge.props.icon).toBe('solar:play-circle-bold');
      expect(currentBadge.props.children).toBe('Current');

      const futureBadge = statusCol.render('future', { status: 'future' });
      expect(futureBadge.props.variant).toBe('warning');
      expect(futureBadge.props.icon).toBe('solar:clock-circle-bold');
      expect(futureBadge.props.children).toBe('To Be Recovered');
    });
  });

  describe('2. loanRepaymentApi.getApprovedLoans follows paginated pages beyond the first 200 loans', () => {
    it('fetches subsequent pages when backend returns a next cursor for recoverable loans', async () => {
      const getSpy = vi.spyOn(http, 'get').mockImplementation(async (url, opts) => {
        if (url === '/api/service_payroll/loan/utils/') {
          return { companies: [{ id: 7 }] };
        }
        if (url === '/api/service_payroll/loan/fetch/') {
          const { status, page } = opts?.params || {};
          if (status === 'ACTIVE' && page === 1) {
            return {
              count: 201,
              next: '/api/service_payroll/loan/fetch/?company_id=7&status=ACTIVE&page=2&page_size=200',
              results: [{ id: 1, remaining_balance: '1000.00', employee_name: 'Alice' }],
            };
          }
          if (status === 'ACTIVE' && page === 2) {
            return {
              count: 201,
              next: null,
              results: [{ id: 201, remaining_balance: '500.00', employee_name: 'Bob' }],
            };
          }
          return { count: 0, next: null, results: [] };
        }
        return {};
      });

      const loans = await loanRepaymentApi.getApprovedLoans();
      expect(loans.map((l) => l.id)).toEqual([1, 201]);
      expect(getSpy).toHaveBeenCalledWith(
        '/api/service_payroll/loan/fetch/',
        expect.objectContaining({
          params: expect.objectContaining({ company_id: 7, status: 'ACTIVE', page: 2, page_size: 200 }),
        })
      );
    });

    it('rejects with an explicit error instead of silently truncating when pagination loops on a repeated next URL', async () => {
      vi.spyOn(http, 'get').mockImplementation(async (url, opts) => {
        if (url === '/api/service_payroll/loan/utils/') {
          return { companies: [{ id: 7 }] };
        }
        if (url === '/api/service_payroll/loan/fetch/') {
          const { status } = opts?.params || {};
          if (status === 'ACTIVE') {
            return {
              count: 999,
              next: '/api/service_payroll/loan/fetch/?company_id=7&status=ACTIVE&page=2&page_size=200',
              results: [{ id: 1, remaining_balance: '1000.00', employee_name: 'Alice' }],
            };
          }
          return { count: 0, next: null, results: [] };
        }
        return {};
      });

      await expect(loanRepaymentApi.getApprovedLoans()).rejects.toThrow(/pagination/i);
    });
  });

  describe('3. CrudWorkspaceHub exposes ARIA tablist/tab/tabpanel semantics', () => {
    it('wires role="tablist", role="tab" (aria-selected, aria-controls), and role="tabpanel" (id, aria-labelledby)', async () => {
      await act(async () => {
        root.render(
          <CrudWorkspaceHub
            title="Loan Calculator"
            skipPermissions
            tabs={[
              { key: 'installment', label: 'Installment', render: () => <div>Installment Body</div> },
              { key: 'schedule', label: 'Schedule', render: () => <div>Schedule Body</div> },
            ]}
            defaultTab="installment"
          />
        );
      });

      const tablist = container.querySelector('[role="tablist"]');
      expect(tablist).not.toBeNull();

      const tabs = Array.from(container.querySelectorAll('[role="tab"]'));
      expect(tabs).toHaveLength(2);
      expect(tabs[0].getAttribute('aria-selected')).toBe('true');
      expect(tabs[1].getAttribute('aria-selected')).toBe('false');

      const panelId = tabs[0].getAttribute('aria-controls');
      expect(panelId).toBeTruthy();

      const panel = container.querySelector('[role="tabpanel"]');
      expect(panel).not.toBeNull();
      expect(panel.id).toBe(panelId);
      expect(panel.getAttribute('aria-labelledby')).toBe(tabs[0].id);

      // Roving tabIndex + Left/Right arrow keyboard focus navigation
      expect(tabs[0].tabIndex).toBe(0);
      expect(tabs[1].tabIndex).toBe(-1);

      tabs[0].focus();
      await act(async () => {
        tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      });
      expect(document.activeElement).toBe(tabs[1]);

      await act(async () => {
        tabs[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      });
      expect(document.activeElement).toBe(tabs[0]);
    });
  });

  describe('4. Loan modal ceiling errors expose aria-invalid and aria-describedby on inputs', () => {
    it('associates ceiling validation errors with loan_amount and total_installments inputs and clears when valid', async () => {
      const record = {
        id: 5,
        company_id: 1,
        loan_type: 7,
        loan_amount: '75000',
        loan_date: '2026-12-10',
        total_installments: '24',
        interest_rate: 5,
        repayment_start_date: '2027-01-01',
        remarks: 'Test',
      };

      await act(async () => {
        root.render(
          <EditMyLoanModal
            show={true}
            onHide={vi.fn()}
            onSubmit={vi.fn()}
            companyId={1}
            record={record}
          />
        );
      });

      const amountInput = document.body.querySelector('input[name="loan_amount"]');
      const installmentsInput = document.body.querySelector('input[name="total_installments"]');
      expect(amountInput).not.toBeNull();
      expect(installmentsInput).not.toBeNull();

      expect(amountInput.getAttribute('aria-invalid')).toBe('true');
      const amountErrId = amountInput.getAttribute('aria-describedby');
      expect(amountErrId).toBeTruthy();
      const amountErrEl = document.getElementById(amountErrId);
      expect(amountErrEl?.textContent).toContain('cannot exceed the maximum allowed');

      expect(installmentsInput.getAttribute('aria-invalid')).toBe('true');
      const instErrId = installmentsInput.getAttribute('aria-describedby');
      expect(instErrId).toBeTruthy();
      const instErrEl = document.getElementById(instErrId);
      expect(instErrEl?.textContent).toContain('12 months');

      // Lower values within policy limits -> invalid state and error association must clear
      const nativeValueSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      ).set;

      await act(async () => {
        nativeValueSetter.call(amountInput, '20000');
        amountInput.dispatchEvent(new Event('input', { bubbles: true }));
        nativeValueSetter.call(installmentsInput, '6');
        installmentsInput.dispatchEvent(new Event('input', { bubbles: true }));
      });

      expect(amountInput.getAttribute('aria-invalid')).not.toBe('true');
      expect(amountInput.getAttribute('aria-describedby')).toBeNull();
      expect(installmentsInput.getAttribute('aria-invalid')).not.toBe('true');
      expect(installmentsInput.getAttribute('aria-describedby')).toBeNull();
    });
  });

  describe('5. Offboarding resignation schemas enforce 10 MB file size limit & modals memoize onOptionResolved', () => {
    it('rejects resignation_letter files larger than 10 MB while accepting 7 MB files', () => {
      const oversizeFile = new File(['x'], 'large-letter.pdf', { type: 'application/pdf' });
      Object.defineProperty(oversizeFile, 'size', { value: 11 * 1024 * 1024 });

      const okFile = new File(['x'], 'ok-letter.pdf', { type: 'application/pdf' });
      Object.defineProperty(okFile, 'size', { value: 7 * 1024 * 1024 });

      const baseSelf = {
        resignation_reason: 'CAREER_GROWTH',
        notice_period_type: '1',
        notice_period_days: 30,
        notice_period_start_date: '2026-12-14',
        payment_in_lieu_amount: '',
      };

      expect(
        myResignationRequestSchema.safeParse({ ...baseSelf, resignation_letter: okFile }).success
      ).toBe(true);
      const badSelf = myResignationRequestSchema.safeParse({
        ...baseSelf,
        resignation_letter: oversizeFile,
      });
      expect(badSelf.success).toBe(false);
      expect(badSelf.error.issues[0].path).toEqual(['resignation_letter']);
      expect(badSelf.error.issues[0].message).toContain('10MB');

      expect(
        resignationSchema.safeParse({
          ...baseSelf,
          employee: '101',
          resignation_letter: okFile,
        }).success
      ).toBe(true);
      const badMgmt = resignationSchema.safeParse({
        ...baseSelf,
        employee: '101',
        resignation_letter: oversizeFile,
      });
      expect(badMgmt.success).toBe(false);
      expect(badMgmt.error.issues[0].path).toEqual(['resignation_letter']);
      expect(badMgmt.error.issues[0].message).toContain('10MB');
    });

    it('uses a stable memoized onOptionResolved callback in EditMyResignationRequestModal so re-renders do not loop', async () => {
      onOptionResolvedCallLog.length = 0;
      const noticePeriodOptions = [
        { value: '5', label: 'Payment in Lieu', raw: { id: 5, notice_period_name: 'Payment in Lieu', notice_period_days: 0 } },
      ];
      const record = {
        id: 12,
        company_id: 1,
        resignation_reason: 'CAREER_GROWTH',
        notice_period_type: 5,
        notice_period_type_display: 'Payment in Lieu',
        actual_notice_period_days: 0,
        notice_period_start_date: '2026-12-14',
        payment_in_lieu_amount: '15000',
      };

      const renderModal = async () => {
        await act(async () => {
          root.render(
            <EditMyResignationRequestModal
              show={true}
              onHide={vi.fn()}
              onSubmit={vi.fn()}
              record={record}
              noticePeriodOptions={noticePeriodOptions}
            />
          );
        });
      };

      await renderModal();
      const callsAfterMount = onOptionResolvedCallLog.filter((c) => c.name === 'notice_period_type');
      expect(callsAfterMount.length).toBe(1);

      // Re-rendering with the same record & options must NOT re-trigger onOptionResolved
      await renderModal();
      const callsAfterRerender = onOptionResolvedCallLog.filter((c) => c.name === 'notice_period_type');
      expect(callsAfterRerender.length).toBe(1);
    });

    it('uses a stable memoized onOptionResolved callback in EditResignationModal as well', async () => {
      onOptionResolvedCallLog.length = 0;
      vi.spyOn(resignationApi, 'getUtils').mockResolvedValue({
        companies: [{ id: 1, name: 'TCL' }],
      });
      const noticePeriodOptions = [
        { value: '5', label: 'Payment in Lieu', raw: { id: 5, notice_period_name: 'Payment in Lieu', notice_period_days: 0 } },
      ];
      const record = {
        id: 14,
        company_id: 1,
        employee: 101,
        resignation_reason: 'CAREER_GROWTH',
        notice_period_type: 5,
        notice_period_type_display: 'Payment in Lieu',
        actual_notice_period_days: 0,
        notice_period_start_date: '2026-12-14',
        payment_in_lieu_amount: '15000',
      };

      const renderModal = async () => {
        await act(async () => {
          root.render(
            <EditResignationModal
              show={true}
              onHide={vi.fn()}
              onSubmit={vi.fn()}
              record={record}
              noticePeriodOptions={noticePeriodOptions}
            />
          );
        });
      };

      await renderModal();
      const callsAfterMount = onOptionResolvedCallLog.filter((c) => c.name === 'notice_period_type');
      expect(callsAfterMount.length).toBe(1);

      await renderModal();
      const callsAfterRerender = onOptionResolvedCallLog.filter((c) => c.name === 'notice_period_type');
      expect(callsAfterRerender.length).toBe(1);
    });
  });

  describe('6. Detail pages gate getDisbursements on view permission and prioritize record.company_id over URL companyId', () => {
    it('does not fetch salary advance disbursements when user lacks view permission, and fetches when viewer has view permission', async () => {
      mockSearchParamsString = 'company=99';
      mockFeaturePermissions = { loading: false, can: { view: false, disburse: false } };

      const getDisbSpy = vi.spyOn(salaryAdvanceApi, 'getDisbursements').mockResolvedValue({
        disbursements: [],
        outstanding_to_disburse: '5000.00',
      });
      const getByIdSpy = vi.spyOn(salaryAdvanceApi, 'getById').mockResolvedValue({
        id: 42,
        company_id: 7,
        employee_name: 'Alice',
        advance_amount: '5000.00',
        total_recovered: '0.00',
        remaining_balance: '5000.00',
        status: 'APPROVED',
      });

      const qc1 = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      await act(async () => {
        root.render(
          <QueryClientProvider client={qc1}>
            <SalaryAdvanceDetailsPage />
          </QueryClientProvider>
        );
      });

      expect(getDisbSpy).not.toHaveBeenCalled();

      // Now grant view permission (without disburse permission) -> disbursements must load AND prefer record.company_id (7) over URL (99)
      mockFeaturePermissions = { loading: false, can: { view: true, disburse: false } };
      const qc2 = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      await act(async () => {
        root.render(
          <QueryClientProvider client={qc2}>
            <SalaryAdvanceDetailsPage />
          </QueryClientProvider>
        );
      });
      await act(async () => {
        await new Promise((r) => setTimeout(r, 0));
      });

      expect(getByIdSpy).toHaveBeenCalledWith('42');
      expect(getDisbSpy).toHaveBeenCalledWith('42');

      const card = container.querySelector('[data-testid="vouchers-card"]');
      expect(card).not.toBeNull();
      expect(card.getAttribute('data-company-id')).toBe('7');
    });

    it('does not fetch loan disbursements when user lacks view permission, and prefers record.company_id over URL companyId', async () => {
      mockSearchParamsString = 'company=99';
      mockFeaturePermissions = { loading: false, can: { view: false, disburse: false } };

      const getDisbSpy = vi.spyOn(loanApi, 'getDisbursements').mockResolvedValue({
        disbursements: [],
        outstanding_to_disburse: '20000.00',
      });
      const getByIdSpy = vi.spyOn(loanApi, 'getById').mockResolvedValue({
        id: 42,
        company_id: 8,
        employee_name: 'Bob',
        loan_amount: '20000.00',
        status: 'ACTIVE',
      });

      const qc1 = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      await act(async () => {
        root.render(
          <QueryClientProvider client={qc1}>
            <LoanDetailsPage />
          </QueryClientProvider>
        );
      });

      expect(getDisbSpy).not.toHaveBeenCalled();

      mockFeaturePermissions = { loading: false, can: { view: true, disburse: false } };
      const qc2 = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      await act(async () => {
        root.render(
          <QueryClientProvider client={qc2}>
            <LoanDetailsPage />
          </QueryClientProvider>
        );
      });
      await act(async () => {
        await new Promise((r) => setTimeout(r, 0));
      });

      expect(getByIdSpy).toHaveBeenCalledWith('42');
      expect(getDisbSpy).toHaveBeenCalledWith('42');

      const card = container.querySelector('[data-testid="vouchers-card"]');
      expect(card).not.toBeNull();
      expect(card.getAttribute('data-company-id')).toBe('8');
    });
  });

  describe('7. SALARY_ADVANCE_DETAIL_CONFIG Outstanding Balance falls back when remaining_balance is null', () => {
    it('computes advance_amount - total_recovered instead of NaN when remaining_balance is null', () => {
      const outstandingStat = SALARY_ADVANCE_DETAIL_CONFIG.stats.find(
        (s) => s.label === 'Outstanding Balance'
      );
      expect(outstandingStat).toBeDefined();

      const recordWithNullBalance = {
        advance_amount: '10000.00',
        total_recovered: '3500.00',
        remaining_balance: null,
        status: 'ACTIVE',
      };

      const formatted = outstandingStat.value(recordWithNullBalance);
      expect(formatted).not.toContain('NaN');
      expect(formatted).toContain('6,500');
      expect(outstandingStat.sub(recordWithNullBalance)).toBe('Remaining to recover');
      expect(outstandingStat.variant(recordWithNullBalance)).toBe('warning');
    });
  });

  describe('8. EmergencyRecordCards renders NextActionChip as a sibling outside the card open button', () => {
    it('does not nest interactive NextActionChip inside a <button> while keeping both onOpen and onNextStep clickable', async () => {
      const onOpen = vi.fn();
      const onNextStep = vi.fn();
      const row = {
        id: 42,
        employee_name: 'Alice Rahman',
        employee_id: 'E17',
        amount: '5000.00',
        status: 'PENDING',
        status_display: 'Pending',
        pay_period_name: 'May 2026',
        created_at: '2026-05-01',
        next_action: { key: 'DISBURSE_ADVANCE', label: 'Disburse Advance' },
      };

      await act(async () => {
        root.render(
          <EmergencyRecordCards data={[row]} onOpen={onOpen} onNextStep={onNextStep} />
        );
      });

      const chip = container.querySelector('[role="button"]');
      expect(chip).not.toBeNull();
      expect(chip.closest('button')).toBeNull();

      const openButton = container.querySelector('button[type="button"]');
      expect(openButton).not.toBeNull();

      await act(async () => {
        openButton.click();
      });
      expect(onOpen).toHaveBeenCalledTimes(1);
      expect(onOpen).toHaveBeenCalledWith(row);
      expect(onNextStep).not.toHaveBeenCalled();

      await act(async () => {
        chip.click();
      });
      expect(onNextStep).toHaveBeenCalledTimes(1);
      expect(onNextStep).toHaveBeenCalledWith(row, 'DISBURSE_ADVANCE');
      expect(onOpen).toHaveBeenCalledTimes(1);
    });
  });

  describe('9. EditEmergencyAdvancePayoutModal offers Retry on failed payroll read and displays server field errors', () => {
    it('renders a Retry control inside the creation-state error alert and displays pay_period and amount server errors', async () => {
      vi.spyOn(emergencyAdvancePayoutApi, 'getUtils').mockResolvedValue({
        payperiods: {
          results: [{ id: 10, period_name: 'May 2026' }],
          next: null,
        },
      });
      const getStateSpy = vi
        .spyOn(emergencyAdvancePayoutApi, 'getCreationState')
        .mockRejectedValueOnce(new Error('Payroll service temporarily unavailable'))
        .mockResolvedValueOnce({
          route: 'ADVANCE',
          cap: 10000,
          suggested_amount: '5000.00',
          payroll: { status: 'NO_RUN' },
          pay_period: { period_name: 'May 2026' },
          headroom_evaluation: null,
        });

      const record = {
        id: 42,
        company_id: 7,
        employee_id: 'E17',
        employee_name: 'Alice Rahman',
        pay_period: 10,
        pay_period_name: 'May 2026',
        amount: '5000.00',
        reason: 'Medical need',
        remarks: '',
      };

      await act(async () => {
        root.render(
          <EditEmergencyAdvancePayoutModal
            show={true}
            onHide={vi.fn()}
            onSubmit={vi.fn()}
            record={record}
            formErrors={{
              pay_period: ['This pay period is closed.'],
              amount: ['Amount exceeds revised emergency cap.'],
            }}
          />
        );
      });
      await act(async () => {
        await new Promise((r) => setTimeout(r, 0));
      });

      expect(getStateSpy).toHaveBeenCalledTimes(1);
      expect(document.body.textContent).toContain('Payroll service temporarily unavailable');
      expect(document.body.textContent).toContain('This pay period is closed.');

      // Find Retry button inside the danger alert and trigger a re-read
      const alertEl = document.body.querySelector('.alert-danger');
      expect(alertEl).not.toBeNull();
      const retryBtn = Array.from(alertEl.querySelectorAll('button')).find((btn) =>
        /retry/i.test(btn.textContent || '')
      );
      expect(retryBtn).toBeDefined();

      await act(async () => {
        retryBtn.click();
      });
      await act(async () => {
        await new Promise((r) => setTimeout(r, 0));
      });

      expect(getStateSpy).toHaveBeenCalledTimes(2);
      expect(document.body.textContent).toContain('Amount exceeds revised emergency cap.');
    });
  });

  describe('10. applyServerErrors and extractErrorMessage parse JSON-stringified 400 Error.message from httpClient', () => {
    it('maps field errors and extracts human-readable message when handleApiError throws Error(JSON.stringify(body))', () => {
      const err400 = new Error(
        JSON.stringify({
          advance_amount: ['Amount exceeds the limit.'],
          reason: ['Reason is too short.'],
        })
      );
      err400.status = 400;

      const setError = vi.fn();
      const mapped = applyServerErrors(err400, setError);
      expect(mapped).toBe(true);
      expect(setError).toHaveBeenCalledWith('advance_amount', {
        type: 'server',
        message: 'Amount exceeds the limit.',
      });
      expect(setError).toHaveBeenCalledWith('reason', {
        type: 'server',
        message: 'Reason is too short.',
      });

      const readable = extractErrorMessage(err400, 'Fallback');
      expect(readable).toBe('Amount exceeds the limit.');
    });

    it('toasts JSON-stringified non_field_errors via handleFormError even when applyServerErrors maps root', () => {
      const toastSpy = vi.spyOn(toastModule, 'showToast').mockImplementation(() => {});
      const err400 = new Error(
        JSON.stringify({
          non_field_errors: ['No available balance left for this payroll run.'],
        })
      );
      err400.status = 400;

      const setError = vi.fn();
      const result = handleFormError(err400, setError, 'Failed to create early payout request.');
      expect(result.mapped).toBe(true);
      expect(result.message).toBe('No available balance left for this payroll run.');
      expect(toastSpy).toHaveBeenCalledWith(
        'No available balance left for this payroll run.',
        'danger'
      );
    });
  });

  describe('11. MyAdvancesPage isolates edit sessions and gates editing until detail hydration completes', () => {
    it('rejects late getById responses from closed/superseded sessions and blocks editing until hydrated', async () => {
      mockSearchParamsString = 'tab=pending';
      mockFeaturePermissions = {
        loading: false,
        can: { view: true, create: true, update: true, submit: true, delete: true },
      };

      const deferred = () => {
        let resolve;
        let reject;
        const promise = new Promise((res, rej) => {
          resolve = res;
          reject = rej;
        });
        return { promise, resolve, reject };
      };

      const defA = deferred();
      const defB = deferred();

      vi.spyOn(myAdvanceApi, 'getPortfolio').mockResolvedValue({
        active: [],
        pending: [
          {
            id: 101,
            advance_amount: '5000.00',
            advance_date: '2026-01-05',
            recovery_start_period: '5',
            status: 'DRAFT',
            status_display: 'Draft',
            can_edit: true,
            reason: 'Reason A',
          },
          {
            id: 102,
            advance_amount: '8000.00',
            advance_date: '2026-01-06',
            recovery_start_period: '6',
            status: 'DRAFT',
            status_display: 'Draft',
            can_edit: true,
            reason: 'Reason B',
          },
        ],
        history: [],
        summary: {},
      });
      vi.spyOn(myAdvanceApi, 'getAdvanceHeadroom').mockResolvedValue({
        headroom: { max_requestable: 50000, basic_cap: 50000, projected_net: 50000 },
        projection: {},
      });
      vi.spyOn(myAdvanceApi, 'getById').mockImplementation((reqId) => {
        if (reqId === 101) return defA.promise;
        if (reqId === 102) return defB.promise;
        return Promise.reject(new Error('Not found'));
      });

      const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      await act(async () => {
        root.render(
          <QueryClientProvider client={qc}>
            <MyAdvancesPage />
          </QueryClientProvider>
        );
      });
      await act(async () => {
        await new Promise((r) => setTimeout(r, 0));
      });

      const clickRowEdit = async (rowIndex) => {
        const rows = Array.from(container.querySelectorAll('tbody tr'));
        expect(rows.length).toBeGreaterThan(rowIndex);
        const toggle = rows[rowIndex].querySelector('button[title="Actions"]');
        expect(toggle).not.toBeNull();
        await act(async () => {
          toggle.dispatchEvent(new MouseEvent('click', { bubbles: true }));
          await new Promise((r) => setTimeout(r, 20));
        });
        const editItems = Array.from(
          document.body.querySelectorAll('[role="button"], a, button, [role="menuitem"], .dropdown-item')
        ).filter((el) => /^edit$/i.test((el.textContent || '').trim()));
        const editItem = editItems[editItems.length - 1];
        expect(editItem).toBeDefined();
        await act(async () => {
          editItem.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        });
      };

      // 1. Open A -> while getById(101) is pending, form must NOT accept edits or enable Save
      await clickRowEdit(0);
      const saveWhileLoading = Array.from(document.body.querySelectorAll('button[type="submit"]')).find(
        (b) => /save changes/i.test(b.textContent || '')
      );
      expect(saveWhileLoading?.disabled).toBe(true);
      expect(document.body.querySelector('textarea[name="reason"]')).toBeNull();

      // 2. Close modal for A (and let row 0 ActionMenu close animation unmount), then open B
      const closeBtn = document.body.querySelector('.modal .btn-close');
      expect(closeBtn).not.toBeNull();
      await act(async () => {
        closeBtn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await new Promise((r) => setTimeout(r, 200));
      });
      await clickRowEdit(1);
      await act(async () => {
        defB.resolve({
          id: 102,
          advance_amount: '8000.00',
          advance_date: '2026-01-06',
          recovery_start_period: '6',
          reason: 'Full Reason B',
          remarks: 'Stored Remarks B',
        });
        await new Promise((r) => setTimeout(r, 0));
      });

      const reasonInput = document.body.querySelector('textarea[name="reason"]');
      expect(reasonInput).not.toBeNull();
      expect(reasonInput.value).toBe('Full Reason B');

      // 3. Now resolve A's stale request LATE -> must NOT overwrite B!
      await act(async () => {
        defA.resolve({
          id: 101,
          advance_amount: '5000.00',
          advance_date: '2026-01-05',
          recovery_start_period: '5',
          reason: 'Stale Reason A',
          remarks: 'Stale Remarks A',
        });
        await new Promise((r) => setTimeout(r, 0));
      });

      expect(document.body.querySelector('textarea[name="reason"]')?.value).toBe('Full Reason B');
    });

    it('clears previous period headroom immediately on the same render when params change in useAdvanceHeadroom', async () => {
      const snapshots = [];
      let resolveB;
      const fetcher = vi.fn(({ period }) => {
        if (period === 'A') {
          return Promise.resolve({ headroom: { max_requestable: 5000 } });
        }
        return new Promise((res) => {
          resolveB = res;
        });
      });

      function Probe({ period }) {
        const st = useAdvanceHeadroom({ fetcher, params: { period }, enabled: true });
        snapshots.push({ period, max: st.data?.headroom?.max_requestable ?? null, loading: st.loading });
        return <div data-max={String(st.data?.headroom?.max_requestable ?? '')} />;
      }

      await act(async () => {
        root.render(<Probe period="A" />);
      });
      await act(async () => {
        await Promise.resolve();
      });
      expect(snapshots[snapshots.length - 1]).toEqual({ period: 'A', max: 5000, loading: false });

      const idxBeforeSwitch = snapshots.length;
      await act(async () => {
        root.render(<Probe period="B" />);
      });

      // Even on the VERY FIRST render with period B, A's cap (5000) must NOT leak under period B
      const firstB = snapshots[idxBeforeSwitch];
      expect(firstB.period).toBe('B');
      expect(firstB.max).toBeNull();
      expect(firstB.loading).toBe(true);

      await act(async () => {
        resolveB({ headroom: { max_requestable: 1000 } });
        await Promise.resolve();
      });
      expect(snapshots[snapshots.length - 1]).toEqual({ period: 'B', max: 1000, loading: false });
    });
  });

  describe('12. Early payout handoff waits for permissionsLoading before consuming ?early_payout_run', () => {
    it('does not discard early_payout_run while permissions are still loading and opens the prefilled modal once permissions resolve', async () => {
      MOCK_ROUTER.replace.mockClear();
      mockSearchParamsString = 'company=1&early_payout_run=301&early_payout_employee=TCL101&early_payout_reason=Urgent';
      mockFeaturePermissions = {
        loading: true,
        can: { view: false, create: false },
      };

      vi.spyOn(earlyPayoutApi, 'getUtils').mockResolvedValue({
        companies: [{ id: 1, name: 'TCL' }],
      });
      vi.spyOn(earlyPayoutApi, 'get').mockResolvedValue({
        results: [],
        count: 0,
      });

      const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      await act(async () => {
        root.render(
          <QueryClientProvider client={qc}>
            <EmployeeEarlyPayoutsPage />
          </QueryClientProvider>
        );
      });
      await act(async () => {
        await new Promise((r) => setTimeout(r, 0));
      });

      // Permissions are STILL loading -> URL params must NOT be stripped yet!
      expect(MOCK_ROUTER.replace).not.toHaveBeenCalled();

      // Now permissions settle with create: true -> prefilled Create modal MUST open!
      mockFeaturePermissions = {
        loading: false,
        can: { view: true, create: true },
      };
      await act(async () => {
        root.render(
          <QueryClientProvider client={qc}>
            <EmployeeEarlyPayoutsPage />
          </QueryClientProvider>
        );
      });
      await act(async () => {
        await new Promise((r) => setTimeout(r, 0));
      });

      const modalTitle = document.body.querySelector('.modal-title');
      expect(modalTitle?.textContent).toContain('Request Early Payout');
      const reasonInput = document.body.querySelector('textarea[name="reason"]');
      expect(reasonInput?.value).toBe('Urgent');
    });
  });
});
