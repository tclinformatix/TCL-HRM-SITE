// @vitest-environment jsdom
import React, { act } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let mockSearchParamsString = '';
let cachedSearchParamsKey = '';
let cachedSearchParamsObj = new URLSearchParams('');
const getStableSearchParams = () => {
  if (cachedSearchParamsKey !== mockSearchParamsString) {
    cachedSearchParamsKey = mockSearchParamsString;
    cachedSearchParamsObj = new URLSearchParams(mockSearchParamsString);
  }
  return cachedSearchParamsObj;
};

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), back: vi.fn() }),
  usePathname: () => '/payroll/payroll-approval',
  useSearchParams: () => getStableSearchParams(),
}));

const toastSpy = vi.fn();
let lastCrudListApi = null;
let mockCrudListResult = null;
let lastCrudListOptions = null;

vi.mock('@/core', async () => {
  const ReactMod = await import('react');
  return {
    AppButton: ({ children, onClick, disabled, loading, type = 'button', ...rest }) => (
      <button type={type} onClick={onClick} disabled={disabled || loading} {...rest}>
        {children}
      </button>
    ),
    ActionConfirmModal: () => null,
    AppModal: ({ show, onHide, title, children, onSubmit, submitLabel = 'Submit', submitting }) =>
      show ? (
        <div role="dialog" aria-label={title}>
          <form onSubmit={onSubmit}>
            {children}
            <button type="submit" disabled={submitting}>
              {submitLabel}
            </button>
            <button type="button" onClick={onHide}>
              Cancel
            </button>
          </form>
        </div>
      ) : null,
    BackButton: ({ onClick }) => (
      <button type="button" onClick={onClick}>
        Back
      </button>
    ),
    CrudListPage: ({ beforeTable, emptyText, crud }) => (
      <div data-testid="crud-list">
        {crud?.error && <div data-testid="crud-error">{String(crud.error?.message || crud.error)}</div>}
        {beforeTable}
        <div data-testid="crud-empty">{emptyText}</div>
      </div>
    ),
    IconifyIcon: () => null,
    UniversalDatePicker: ({ value, onChange }) => (
      <input value={value || ''} onChange={onChange} />
    ),
    UniversalSearchableDropdown: ({ label, value, options = [], onChange, onValueChange }) => (
      <select
        aria-label={label || 'dropdown'}
        value={value || ''}
        onChange={(e) => {
          onChange?.(e);
          onValueChange?.(e.target.value);
        }}
      >
        <option value="">Select</option>
        {options.map((opt) => (
          <option key={String(opt.value)} value={String(opt.value)}>
            {opt.label}
          </option>
        ))}
      </select>
    ),
    defineModuleConfig: (key, cfg) => ({ featureKey: key, ...cfg }),
    FEATURE_KEYS: {
      PAYROLL_SETTINGS: 'payroll-settings',
      PAYROLL_APPROVAL: 'payroll-approval',
      PAYROLL_SIGNATORY: 'payroll-signatory',
    },
    HEADER_ACTIONS: { CREATE: 'create', MODEL_HISTORY: 'history' },
    LIST_ACTIONS: { EDIT: 'edit', DELETE: 'delete', HISTORY: 'history' },
    formatCurrency: (v) => String(v ?? 0),
    showToast: (...args) => toastSpy(...args),
    useCrudList: (config, api, options) => {
      lastCrudListApi = api;
      lastCrudListOptions = options;
      return (
        mockCrudListResult || {
          can: { view: true, approve: true, reject: true, create: true, update: true, delete: true },
          filterValues: {},
          searchText: '',
          tableLoading: false,
          permissionsLoading: false,
          records: [],
          handleFilterChange: vi.fn(),
          refetch: vi.fn(),
        }
      );
    },
    useModal: () => {
      const [open, setOpen] = ReactMod.useState(false);
      return {
        open,
        show: () => setOpen(true),
        hide: () => setOpen(false),
      };
    },
  };
});

const mockPayrollRunApi = {
  getRunSummary: vi.fn(),
  verify: vi.fn(),
  fetchExcluded: vi.fn(),
};
vi.mock('@/app/(admin)/payroll/payroll-run-management/utils/payrollRunApi', () => ({
  payrollRunApi: mockPayrollRunApi,
}));

const mockCostCenterApi = {
  getUnassigned: vi.fn(),
  getAssignments: vi.fn(),
  bulkAssign: vi.fn(),
  updateAssignment: vi.fn(),
  deactivateAssignment: vi.fn(),
};
vi.mock('@/app/(admin)/payroll/payroll-run-management/utils/payrollCostCenterApi', () => ({
  payrollCostCenterApi: mockCostCenterApi,
  ASSIGNMENT_REASON_LABELS: {},
}));

const mockBankAdviceApi = {
  eligibleEmployees: vi.fn(),
  templateOptions: vi.fn(),
  generate: vi.fn(),
  issue: vi.fn(),
};
const mockBankAdviceTemplateApi = {
  list: vi.fn(),
};
vi.mock('@/utils/bankAdviceApi', () => ({
  default: mockBankAdviceApi,
  bankAdviceTemplateApi: mockBankAdviceTemplateApi,
}));

vi.mock('@/utils/paymentSourceApi', () => ({
  bankAdvicePaymentSources: { bankAccounts: vi.fn().mockResolvedValue({ results: [] }) },
  payrollPaymentSources: {
    bankAccounts: vi.fn().mockResolvedValue({ results: [] }),
    cashAccounts: vi.fn().mockResolvedValue({ results: [] }),
  },
  PAYMENT_METHODS: [{ value: 'BANK_TRANSFER', label: 'Bank Transfer' }],
}));

const mockDisbursementSettingsApi = {
  get: vi.fn(),
  save: vi.fn(),
};
vi.mock('@/utils/payrollDisbursementSettingsApi', () => ({
  default: mockDisbursementSettingsApi,
}));

const mockPayrollApprovalApi = {
  getAll: vi.fn(),
  getById: vi.fn(),
  approve: vi.fn(),
  reject: vi.fn(),
};
vi.mock('@/app/(admin)/payroll/payroll-approval/utils/payrollApprovalApi', () => ({
  APPROVAL_STATUS_OPTIONS: [],
  STATUS_SORT_ORDER: { Pending: 0, Approved: 1, Rejected: 2 },
  isOverrideTransition: () => false,
  payrollApprovalApi: mockPayrollApprovalApi,
}));
vi.mock('@/app/(admin)/payroll/payroll-approval/hooks/usePayrollApprovalTableConfig', () => ({
  usePayrollApprovalTableConfig: () => ({ columns: [] }),
}));
vi.mock('@/app/(admin)/payroll/payroll-approval/modals/ApprovalActionModal', () => ({
  default: () => null,
}));
vi.mock('@/app/(admin)/payroll/payroll-approval/modals/ApprovalDetailsModal', () => ({
  default: () => null,
}));
vi.mock('@/app/(admin)/payroll/payroll-approval/modals/OverrideConfirmModal', () => ({
  default: () => null,
}));
vi.mock('@/app/(admin)/payroll/payroll-approval/modals/ViewPayrollRunModal', () => ({
  default: () => null,
}));

const mockPayrollSignatoryApi = {
  getAll: vi.fn(),
  getCompanies: vi.fn().mockResolvedValue([]),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
};
vi.mock('@/app/(admin)/payroll/payroll-signatory/utils/payrollSignatoryApi', () => ({
  payrollSignatoryApi: mockPayrollSignatoryApi,
}));
vi.mock('@/app/(admin)/payroll/payroll-signatory/hooks/usePayrollSignatoryTableConfig', () => ({
  usePayrollSignatoryTableConfig: () => ({ columns: [] }),
}));
vi.mock('@/app/(admin)/payroll/payroll-signatory/modals/SignatoryLayerFormModal', () => ({
  default: () => null,
}));
vi.mock('@/app/(admin)/payroll/payroll-signatory/modals/ViewSignatoryLayerModal', () => ({
  default: () => null,
}));
vi.mock('@/app/(admin)/payroll/payroll-signatory/modals/DeleteSignatoryLayerModal', () => ({
  default: () => null,
}));

const flush = async (ticks = 5) => {
  for (let i = 0; i < ticks; i += 1) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
  }
};

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

describe('Day 9 Payroll TDD fixes', () => {
  let container;
  let root;
  let queryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParamsString = '';
    lastCrudListApi = null;
    lastCrudListOptions = null;
    mockCrudListResult = null;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    queryClient = createTestQueryClient();
  });

  afterEach(async () => {
    await act(async () => {
      root?.unmount();
    });
    container?.remove();
    queryClient?.clear();
  });

  const renderWithQuery = async (ui) => {
    await act(async () => {
      root.render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
    });
    await flush();
  };

  it('F1: payroll-approval rethrows transient single-lookup errors instead of showing 404 Not Found', async () => {
    const { default: PayrollApprovalPage } = await import(
      '@/app/(admin)/payroll/payroll-approval/page.jsx'
    );
    mockSearchParamsString = 'id=42';
    const timeoutErr = new Error('Gateway Timeout');
    timeoutErr.status = 504;
    mockPayrollApprovalApi.getById.mockRejectedValueOnce(timeoutErr);

    await renderWithQuery(<PayrollApprovalPage />);
    await expect(lastCrudListApi.get({ page: 1, page_size: 10 })).rejects.toThrow('Gateway Timeout');
    await flush();
    expect(container.textContent).not.toContain('404 - Approval Not Found');
  });

  it('F1b: payroll-approval shows 404 Not Found only on confirmed 404 or 403', async () => {
    const { default: PayrollApprovalPage } = await import(
      '@/app/(admin)/payroll/payroll-approval/page.jsx'
    );
    mockSearchParamsString = 'id=99';
    const notFoundErr = new Error('Not found');
    notFoundErr.status = 404;
    mockPayrollApprovalApi.getById.mockRejectedValueOnce(notFoundErr);

    await renderWithQuery(<PayrollApprovalPage />);
    let res;
    await act(async () => {
      res = await lastCrudListApi.get({ page: 1, page_size: 10 });
    });
    expect(res.results).toEqual([]);
    await flush();
    expect(container.textContent).toContain('404 - Approval Not Found');
  });

  it('U4: payroll-approval returns fresh rows after invalidation instead of stale cache', async () => {
    const { default: PayrollApprovalPage } = await import(
      '@/app/(admin)/payroll/payroll-approval/page.jsx'
    );
    mockPayrollApprovalApi.getAll
      .mockResolvedValueOnce([{ id: 1, status: 'Pending', payroll_run_name: 'Jan' }])
      .mockResolvedValueOnce([{ id: 1, status: 'Approved', payroll_run_name: 'Jan' }]);

    await renderWithQuery(<PayrollApprovalPage />);
    const first = await lastCrudListApi.get({ page: 1, page_size: 10 });
    expect(first.results[0].status).toBe('Pending');

    await queryClient.invalidateQueries({ queryKey: ['payroll-approval'] });
    const second = await lastCrudListApi.get({ page: 1, page_size: 10 });
    expect(second.results[0].status).toBe('Approved');
  });

  it('U21: payroll-signatory returns fresh layers after invalidation instead of stale cache', async () => {
    const { default: PayrollSignatoryPage } = await import(
      '@/app/(admin)/payroll/payroll-signatory/page.jsx'
    );
    mockPayrollSignatoryApi.getAll
      .mockResolvedValueOnce([{ id: 1, company: 1, company_name: 'Old Co', signatory_layer: 1 }])
      .mockResolvedValueOnce([{ id: 1, company: 1, company_name: 'New Co', signatory_layer: 1 }]);

    await renderWithQuery(<PayrollSignatoryPage />);
    const first = await lastCrudListApi.get({ page: 1, page_size: 10 });
    expect(first.results[0].company_name).toBe('Old Co');

    await queryClient.invalidateQueries({ queryKey: ['payroll-signatory'] });
    const second = await lastCrudListApi.get({ page: 1, page_size: 10 });
    expect(second.results[0].company_name).toBe('New Co');
  });

  it('F2: PayrollRunSummaryTab does not let an in-flight pre-save request hide a later save', async () => {
    const { default: PayrollRunSummaryTab } = await import(
      '@/app/(admin)/payroll/payroll-run-management/components/PayrollRunSummaryTab.jsx'
    );
    let resolveFirst;
    mockPayrollRunApi.getRunSummary
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve;
          })
      )
      .mockResolvedValueOnce({
        title: 'Summary Post-Save',
        columns: [{ key: 'basic', header: 'Basic' }],
        tables: [{ title: 'T', rows: [{ label: 'Total', is_total: true, values: { basic: 5000 }, total: 5000 }] }],
      });

    const pendingSaveRef = { current: null };
    await renderWithQuery(
      <PayrollRunSummaryTab runId={10} pendingSaveRef={pendingSaveRef} fallbackUrl="/payroll" />
    );

    // User leaves Summary before first fetch finishes
    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <div>Other Tab</div>
        </QueryClientProvider>
      );
    });

    // User edits & saves on spreadsheet while first request is still pending
    let resolveSave;
    pendingSaveRef.current = new Promise((r) => {
      resolveSave = r;
    });

    // User re-opens Summary while first fetch is still in-flight
    await renderWithQuery(
      <PayrollRunSummaryTab runId={10} pendingSaveRef={pendingSaveRef} fallbackUrl="/payroll" />
    );

    // Pre-save response arrives before/around save completion
    await act(async () => {
      resolveFirst({
        title: 'Summary Pre-Save',
        columns: [{ key: 'basic', header: 'Basic' }],
        tables: [{ title: 'T', rows: [{ label: 'Total', is_total: true, values: { basic: 1000 }, total: 1000 }] }],
      });
    });
    await flush();

    // Save completes
    await act(async () => {
      resolveSave();
    });
    await flush(10);

    expect(mockPayrollRunApi.getRunSummary).toHaveBeenCalledTimes(2);
    expect(container.textContent).toContain('Summary Post-Save');
    expect(container.textContent).not.toContain('Summary Pre-Save');
  });

  it('F2b: cancelled PayrollRunSummaryTab fetch does not consume a later pending save', async () => {
    const { default: PayrollRunSummaryTab } = await import(
      '@/app/(admin)/payroll/payroll-run-management/components/PayrollRunSummaryTab.jsx'
    );
    let resolveA;
    let resolveB;
    mockPayrollRunApi.getRunSummary
      .mockImplementationOnce(() => new Promise((r) => { resolveA = r; }))
      .mockImplementationOnce(() => new Promise((r) => { resolveB = r; }))
      .mockResolvedValueOnce({
        title: 'Summary After S2',
        columns: [{ key: 'basic', header: 'Basic' }],
        tables: [{ title: 'T', rows: [{ label: 'Total', is_total: true, values: { basic: 9000 }, total: 9000 }] }],
      });

    const pendingSaveRef = { current: null };
    await renderWithQuery(
      <PayrollRunSummaryTab runId={11} pendingSaveRef={pendingSaveRef} fallbackUrl="/payroll" />
    );

    // Unmount and remount with save S1 pending -> cancels fetch A, starts fetch B
    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <div>Other Tab</div>
        </QueryClientProvider>
      );
    });
    let resolveS1;
    pendingSaveRef.current = new Promise((r) => { resolveS1 = r; });
    await renderWithQuery(
      <PayrollRunSummaryTab runId={11} pendingSaveRef={pendingSaveRef} fallbackUrl="/payroll" />
    );
    await act(async () => { resolveS1(); });
    await flush(5);

    // Save S2 arrives while cancelled fetch A is still in-flight
    let resolveS2;
    pendingSaveRef.current = new Promise((r) => { resolveS2 = r; });

    // Cancelled fetch A resolves first: it must NOT consume S2
    await act(async () => {
      resolveA({
        title: 'Summary Stale A',
        columns: [{ key: 'basic', header: 'Basic' }],
        tables: [{ title: 'T', rows: [{ label: 'Total', is_total: true, values: { basic: 100 }, total: 100 }] }],
      });
    });
    await flush(5);
    expect(pendingSaveRef.current).not.toBeNull();

    // Live fetch B resolves and sees S2 still waiting -> awaits S2 and fetches Summary After S2
    await act(async () => {
      resolveB({
        title: 'Summary Stale B',
        columns: [{ key: 'basic', header: 'Basic' }],
        tables: [{ title: 'T', rows: [{ label: 'Total', is_total: true, values: { basic: 500 }, total: 500 }] }],
      });
    });
    await flush(5);
    await act(async () => { resolveS2(); });
    await flush(10);

    expect(mockPayrollRunApi.getRunSummary).toHaveBeenCalledTimes(3);
    expect(container.textContent).toContain('Summary After S2');
  });

  it('F3: GenerateBankAdviceModal invalidates bank-advice-eligible after generating advice', async () => {
    const { default: GenerateBankAdviceModal } = await import(
      '@/app/(admin)/payroll/payroll-run-management/modals/GenerateBankAdviceModal.jsx'
    );
    mockBankAdviceApi.eligibleEmployees.mockResolvedValue({
      employees: [
        {
          employee_id: 'E-1',
          name: 'Alice',
          location_id: 1,
          location_name: 'HQ',
          net_salary: '1000.00',
          eligible: true,
          selectable: true,
          flags: [],
        },
      ],
      locations: [{ id: 1, name: 'HQ' }],
      payroll_run: { id: 55, can_generate: true },
    });
    mockBankAdviceApi.templateOptions.mockResolvedValue({ templates: [], selected_id: null });
    mockBankAdviceApi.generate.mockResolvedValue({
      id: 77,
      reference_no: 'ADV-77',
      status: 'DRAFT',
      warnings: [],
    });

    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    await renderWithQuery(
      <GenerateBankAdviceModal
        show
        onHide={vi.fn()}
        payrollRun={{ id: 55, company: 1 }}
        onGenerated={vi.fn()}
      />
    );
    await flush(8);

    const bankInput = container.querySelector('input[placeholder="e.g. Trust Bank Ltd"]');
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(bankInput, 'Trust Bank');
      bankInput.dispatchEvent(new Event('input', { bubbles: true }));
      bankInput.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await flush();

    const form = container.querySelector('form');
    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    await flush(8);

    expect(mockBankAdviceApi.generate).toHaveBeenCalledTimes(1);
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['bank-advice-eligible', 55],
    });
  });

  it('F4: AssignCostCentersModal does not report stale count or auto-close when refetchUnassigned fails', async () => {
    const { default: AssignCostCentersModal } = await import(
      '@/app/(admin)/payroll/payroll-run-management/modals/AssignCostCentersModal.jsx'
    );
    mockCostCenterApi.getAssignments.mockResolvedValue({ data: [] });
    mockCostCenterApi.getUnassigned
      .mockResolvedValueOnce({
        company_id: 'erp-1',
        count: 2,
        cost_centers: [{ id: 10, cost_center_name: 'CC-10' }],
        employees: [
          { employee_id: 'E-1', employee_name: 'Alice', reason: 'NO_LOCATION_CC' },
          { employee_id: 'E-2', employee_name: 'Bob', reason: 'NO_LOCATION_CC' },
        ],
      })
      .mockRejectedValueOnce(new Error('Network down'));
    mockCostCenterApi.bulkAssign.mockResolvedValue({ created: 2, updated: 0 });

    const onHide = vi.fn();
    const onAssigned = vi.fn();

    await renderWithQuery(
      <AssignCostCentersModal
        show
        onHide={onHide}
        companyReferenceId={1}
        onAssigned={onAssigned}
      />
    );
    await flush(8);

    // Pick a cost centre for E-1
    const dropdowns = container.querySelectorAll('select');
    await act(async () => {
      dropdowns[dropdowns.length - 1].value = '10';
      dropdowns[dropdowns.length - 1].dispatchEvent(new Event('change', { bubbles: true }));
    });
    await flush();

    const form = container.querySelector('form');
    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    await flush(10);

    expect(mockCostCenterApi.bulkAssign).toHaveBeenCalledTimes(1);
    expect(onHide).not.toHaveBeenCalled();
    expect(onAssigned).not.toHaveBeenCalledWith(2);
    expect(onAssigned).toHaveBeenCalledWith();
    const toastMessages = toastSpy.mock.calls.map((c) => String(c[0]));
    expect(toastMessages.some((m) => /still need a cost centre/i.test(m))).toBe(false);
  });

  it('F5: DisbursementSettingsCard keeps unsaved edits on background refetch and keeps Save enabled', async () => {
    const { default: DisbursementSettingsCard } = await import(
      '@/app/(admin)/payroll/payroll-settings/components/DisbursementSettingsCard.jsx'
    );
    mockBankAdviceTemplateApi.list.mockResolvedValue([]);
    let resolveRefetch;
    mockDisbursementSettingsApi.get
      .mockResolvedValueOnce({
        id: 1,
        bank_advice_ref_pattern: 'OLD-{serial}',
        bank_advice_serial: 10,
        default_payment_method: 'PER_EMPLOYEE',
      })
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveRefetch = resolve;
          })
      );

    await renderWithQuery(<DisbursementSettingsCard companyId={1} canUpdate />);
    await flush(8);

    const patternInput = container.querySelector('input[type="text"], input:not([type])');
    expect(patternInput).toBeTruthy();

    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(patternInput, 'CUSTOM-{serial}');
      patternInput.dispatchEvent(new Event('input', { bubbles: true }));
      patternInput.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await flush();

    let saveDisabledDuringRefetch;
    try {
      // Trigger a background refetch directly via TanStack Query
      queryClient.refetchQueries({ queryKey: ['payroll-disbursement-settings', 1] });
      await flush(3);

      const saveBtn = Array.from(container.querySelectorAll('button')).find((b) =>
        /Save/i.test(b.textContent || '')
      );
      saveDisabledDuringRefetch = saveBtn?.disabled;
    } finally {
      if (resolveRefetch) {
        await act(async () => {
          resolveRefetch({
            id: 1,
            bank_advice_ref_pattern: 'OLD-{serial}',
            bank_advice_serial: 11,
            default_payment_method: 'PER_EMPLOYEE',
          });
        });
        await flush(8);
      }
    }

    expect(saveDisabledDuringRefetch).toBe(false);
    expect(patternInput.value).toBe('CUSTOM-{serial}');
  });

  it('U17: useRunEmployeeSelection surfaces payrollRunApi.verify failures via toast', async () => {
    const { default: useRunEmployeeSelection } = await import(
      '@/app/(admin)/payroll/payroll-run-management/hooks/useRunEmployeeSelection.js'
    );
    mockPayrollRunApi.verify.mockRejectedValueOnce(new Error('Verify service unavailable'));
    mockPayrollRunApi.fetchExcluded.mockResolvedValue({ results: [], count: 0 });

    const selectedLocations = ['10'];
    function Harness() {
      useRunEmployeeSelection({
        companyId: '1',
        selectedLocations,
        payPeriodId: '20',
      });
      return null;
    }

    await renderWithQuery(<Harness />);
    await flush(10);

    expect(toastSpy).toHaveBeenCalledWith(
      expect.stringMatching(/Verify service unavailable/i),
      'danger'
    );
  });

  it('Attendance Pay Rules filter config uses distinct Attendance Status dropdown key', async () => {
    const { ATTENDANCE_PAY_RULES_CONFIG } = await import(
      '@/app/(admin)/payroll/payroll-settings/config/module.config.js'
    );
    const { DROPDOWN_REGISTRY } = await import('@/core/config/dropdownRegistry.js');
    expect(ATTENDANCE_PAY_RULES_CONFIG.filterKeys).not.toContain('status');
    const [statusKey] = ATTENDANCE_PAY_RULES_CONFIG.filterKeys;
    expect(DROPDOWN_REGISTRY[statusKey]).toBeTruthy();
    expect(DROPDOWN_REGISTRY[statusKey].responseKey).toBe('status_choices');
    expect(DROPDOWN_REGISTRY[statusKey].queryParamKey).toBe('status');
    expect(DROPDOWN_REGISTRY[statusKey].label).not.toBe(DROPDOWN_REGISTRY.is_active.label);
  });
});
