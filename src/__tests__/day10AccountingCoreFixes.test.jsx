// @vitest-environment jsdom
import React, { act } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('@/core', async () => {
  const ReactMod = await import('react');
  const passthroughForm = {
    control: {},
    handleSubmit: (fn) => (e) => {
      e?.preventDefault?.();
      return fn({});
    },
    watch: () => '',
    reset: vi.fn(),
    setValue: vi.fn(),
    getValues: () => ({}),
    formState: { errors: {} },
  };
  return {
    ActionConfirmModal: () => null,
    AppButton: ({ children, onClick, disabled, loading, type = 'button', ...rest }) => (
      <button type={type} onClick={onClick} disabled={disabled || loading} {...rest}>
        {children}
      </button>
    ),
    AppModal: ({ show, onHide, title, children, onSubmit, submitDisabled, submitLabel = 'Submit' }) =>
      show ? (
        <div role="dialog" aria-label={typeof title === 'string' ? title : 'modal'}>
          <form onSubmit={onSubmit}>
            {children}
            <button type="submit" disabled={submitDisabled}>
              {submitLabel}
            </button>
            <button type="button" onClick={onHide}>
              Cancel
            </button>
          </form>
        </div>
      ) : null,
    CrudModal: ({ show, onHide, title, children, onSubmit, submitLabel = 'Submit' }) =>
      show ? (
        <div role="dialog" aria-label={typeof title === 'string' ? title : 'modal'}>
          <form onSubmit={onSubmit}>
            {children}
            <button type="submit">{submitLabel}</button>
            <button type="button" onClick={onHide}>
              Cancel
            </button>
          </form>
        </div>
      ) : null,
    TableView: () => <div data-testid="table-view" />,
    defineModuleConfig: (key, cfg) => ({ featureKey: key, ...cfg }),
    FEATURE_KEYS: {},
    PERMISSIONS: {},
    GlobalDropdown: ({ label, options = [], value, onChange }) => (
      <select
        aria-label={label || 'dropdown'}
        value={value || ''}
        onChange={(e) => onChange?.(e)}
      >
        <option value="">Select</option>
        {options.map((o) => (
          <option key={String(o.value ?? o.id)} value={String(o.value ?? o.id)}>
            {o.label ?? o.name}
          </option>
        ))}
      </select>
    ),
    HistoryViewModal: () => null,
    IconifyIcon: () => null,
    ModelHistoryButton: () => null,
    RHFCheckbox: () => null,
    RHFDatePicker: () => null,
    RHFDropdown: ({ label, options = [], name }) => (
      <select aria-label={label || name} data-name={name}>
        <option value="">Select</option>
        {options.map((o) => (
          <option key={String(o.value ?? o.id)} value={String(o.value ?? o.id)}>
            {o.label ?? o.name}
          </option>
        ))}
      </select>
    ),
    RHFNumberInput: () => null,
    RHFSearchableDropdown: ({ label, options = [], name }) => (
      <select aria-label={label || name} data-name={name}>
        <option value="">Select</option>
        {options.map((o) => (
          <option key={String(o.value ?? o.id)} value={String(o.value ?? o.id)}>
            {o.label ?? o.name}
          </option>
        ))}
      </select>
    ),
    RHFSwitch: () => null,
    RHFTextInput: () => null,
    RHFTextarea: () => null,
    RecordHistoryModal: () => null,
    SmartTableSection: ({
      data = [],
      tableData = [],
      loading,
      tableLoading,
      pagination,
      onPageChange,
    }) => {
      const rows = data.length ? data : tableData;
      return (
        <div
          data-testid="smart-table"
          data-loading={String(Boolean(loading || tableLoading))}
          data-current-page={String(pagination?.currentPage ?? '')}
          data-prev-page={String(pagination?.previousPage ?? '')}
          data-next-page={String(pagination?.nextPage ?? '')}
        >
          {onPageChange && pagination?.nextPage != null && (
            <button
              type="button"
              data-testid="next-page-btn"
              onClick={() => onPageChange(pagination.nextPage)}
            >
              Next
            </button>
          )}
          {rows.map((row, idx) => (
            <span key={String(row.id ?? idx)} className="row-label">
              {row.name || row.code || row.display_name || row.policy_name || row.id}
            </span>
          ))}
        </div>
      );
    },
    UniversalDatePicker: ({ value, onChange }) => (
      <input type="date" value={value || ''} onChange={onChange} />
    ),
    UniversalSearchableDropdown: ({ label, options = [], value, onChange }) => (
      <select aria-label={label || 'search-dd'} value={value || ''} onChange={(e) => onChange?.(e)}>
        <option value="">Select</option>
        {options.map((o) => (
          <option key={String(o.value ?? o.id)} value={String(o.value ?? o.id)}>
            {o.label ?? o.name}
          </option>
        ))}
      </select>
    ),
    addMoney: (a, b) => Number(a || 0) + Number(b || 0),
    subMoney: (a, b) => Number(a || 0) - Number(b || 0),
    cmpMoney: (a, b) => Number(a || 0) - Number(b || 0),
    toNumber: (v) => Number(v || 0),
    applyServerErrors: vi.fn(),
    formatAmount: (v) => String(v ?? '0'),
    formatCurrency: (v) => String(v ?? '0'),
    formatDate: (v) => String(v ?? ''),
    handleFormError: vi.fn(),
    readEventValue: (e) => e?.target?.value ?? e ?? '',
    showToast: vi.fn(),
    sumMoney: (items = [], _scale, getter) =>
      items.reduce((acc, item) => acc + Number(getter ? getter(item) : item || 0), 0),
    todayDhaka: () => '2026-12-15',
    useCompanySolver: ({ companies = [] } = {}) => ({
      companies,
      loading: false,
      companyId: '1',
      handleCompanyChange: vi.fn(),
    }),
    RHFCompanyField: () => null,
    RHFLineItemsGrid: () => null,
    useModal: () => {
      const [open, setOpen] = ReactMod.useState(false);
      return { open, show: () => setOpen(true), hide: () => setOpen(false) };
    },
    zodResolver: () => async (values) => ({ values, errors: {} }),
    __passthroughForm: passthroughForm,
  };
});

// Accounting Configuration API mocks
const mockCurrencyApi = { getAll: vi.fn(), getHistory: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() };
const mockUtilityApi = { getUtils: vi.fn() };
vi.mock('@/app/(admin)/accounting/accounting-configuration/utils/accountingConfigApi', () => ({
  currencyApi: mockCurrencyApi,
  fiscalPeriodApi: { getAll: vi.fn() },
  fiscalYearApi: { getAll: vi.fn() },
  fxRateApi: { getAll: vi.fn() },
  accountingUtilityApi: mockUtilityApi,
  accountingConfigApi: { create: vi.fn(), update: vi.fn() },
}));
vi.mock('@/app/(admin)/accounting/accounting-configuration/components/CurrencyTableSection', () => ({
  default: ({ currencies = [], data = [], loading }) => {
    const rows = data.length ? data : currencies;
    return (
      <div data-testid="currency-table" data-loading={String(Boolean(loading))}>
        {rows.map((c) => (
          <span key={c.id}>{c.name}</span>
        ))}
      </div>
    );
  },
}));
vi.mock('@/app/(admin)/accounting/accounting-configuration/hooks/useCurrencyTableConfig', () => ({
  useCurrencyTableConfig: () => ({ columns: [] }),
}));
vi.mock('@/app/(admin)/accounting/accounting-configuration/modals/CurrencyModal', () => ({
  default: () => null,
}));

const mockSubLedgerApi = { getAll: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn(), getHistory: vi.fn() };
vi.mock('@/app/(admin)/accounting/accounting-configuration/utils/subLedgerApi', () => ({
  subLedgerApi: mockSubLedgerApi,
}));
vi.mock('@/app/(admin)/accounting/accounting-configuration/hooks/useSubLedgerPolicyTableConfig', () => ({
  accountLabel: (a) => a?.name || '',
  useSubLedgerPolicyTableConfig: () => ({ columns: [] }),
}));
vi.mock('@/app/(admin)/accounting/accounting-configuration/steps/subledger/SubLedgerPolicyModal', () => ({
  default: () => null,
}));

const mockSubsidiaryApi = { getAll: vi.fn(), getEntityTypes: vi.fn().mockResolvedValue([]), create: vi.fn(), update: vi.fn(), delete: vi.fn() };
vi.mock('@/app/(admin)/accounting/accounting-configuration/utils/subsidiaryEntityApi', () => ({
  subsidiaryEntityApi: mockSubsidiaryApi,
}));
vi.mock('@/app/(admin)/accounting/accounting-configuration/hooks/useSubsidiaryEntityTableConfig', () => ({
  useSubsidiaryEntityTableConfig: () => ({ columns: [] }),
}));
vi.mock('@/app/(admin)/accounting/accounting-configuration/steps/subsidiary/SubsidiaryEntityModal', () => ({
  default: () => null,
}));

// Bank Management API mocks (F5 & F6)
const mockBankApi = {
  getBranches: vi.fn(),
  branches: { listByBank: vi.fn() },
  accounts: { statusHistory: vi.fn(), glBalance: vi.fn() },
};
vi.mock('@/app/(admin)/accounting/bank-management/utils/bankApi', () => ({
  bankApi: mockBankApi,
  default: mockBankApi,
}));
vi.mock('@/app/(admin)/accounting/bank-management/hooks/useAccountHistoryTableConfig', () => ({
  useAccountHistoryTableConfig: () => ({ columns: [] }),
}));
vi.mock('@/app/(admin)/accounting/bank-management/components/AssetAccountPicker', () => ({
  default: () => null,
}));

// Payment Allocation API mocks (F7 & F9)
const mockPaymentApi = {
  payables: { open: vi.fn() },
};
vi.mock('@/app/(admin)/accounting/payment-management/utils/paymentApi', () => ({
  paymentApi: mockPaymentApi,
  default: mockPaymentApi,
}));

// Receipt Modal API mocks (F8)
const mockReceiptApi = {
  lookups: {
    companies: vi.fn().mockResolvedValue([]),
    cheques: vi.fn().mockResolvedValue([]),
    subsidiaryEntities: vi.fn().mockResolvedValue([]),
    bankAccounts: vi.fn(),
  },
};
vi.mock('@/app/(admin)/accounting/receipt-management/utils/receiptApi', () => ({
  receiptApi: mockReceiptApi,
  default: mockReceiptApi,
}));

// Voucher useCompanyFormData API mocks (F10)
const mockVoucherUtilsApi = {
  getCompanyCurrencies: vi.fn(),
  getCOAUtils: vi.fn(),
};
vi.mock('@/app/(admin)/accounting/voucher-management/utils/voucherApi', () => ({
  voucherUtilsApi: mockVoucherUtilsApi,
}));

const flush = async (ticks = 5) => {
  for (let i = 0; i < ticks; i += 1) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
  }
};

describe('Day 10 Accounting Core GL (+ Bonus Day 11) TDD fixes', () => {
  let container;
  let root;
  let queryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
  });

  afterEach(async () => {
    await act(async () => {
      root?.unmount();
    });
    container?.remove();
    queryClient?.clear();
  });

  const renderQ = async (ui) => {
    await act(async () => {
      root.render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
    });
    await flush(6);
  };

  it('F1: CurrencyTab does not show Company A rows while Company B is loading', async () => {
    const { default: CurrencyTab } = await import(
      '@/app/(admin)/accounting/accounting-configuration/components/CurrencyTab.jsx'
    );
    let resolveB;
    mockCurrencyApi.getAll
      .mockResolvedValueOnce({ results: [{ id: 1, name: 'Company A BDT' }], current_page: 1, total_pages: 1, count: 1 })
      .mockImplementationOnce(() => new Promise((r) => { resolveB = r; }));

    await renderQ(
      <CurrencyTab uiPermissions={{ canView: true }} showAlert={vi.fn()} companyId="A" />
    );
    expect(container.textContent).toContain('Company A BDT');

    try {
      await renderQ(
        <CurrencyTab uiPermissions={{ canView: true }} showAlert={vi.fn()} companyId="B" />
      );
      expect(container.textContent).not.toContain('Company A BDT');
    } finally {
      if (resolveB) {
        await act(async () => {
          resolveB({ results: [{ id: 2, name: 'Company B USD' }], current_page: 1, total_pages: 1, count: 1 });
        });
        await flush();
      }
    }
    expect(container.textContent).toContain('Company B USD');
  });

  it('F4: SubLedgerPolicyStep does not show Company A policies while Company B is loading', async () => {
    const { default: SubLedgerPolicyStep } = await import(
      '@/app/(admin)/accounting/accounting-configuration/steps/subledger/SubLedgerPolicyStep.jsx'
    );
    let resolveB;
    mockSubLedgerApi.getAll
      .mockResolvedValueOnce([{ id: 11, name: 'Policy A' }])
      .mockImplementationOnce(() => new Promise((r) => { resolveB = r; }));

    await renderQ(
      <SubLedgerPolicyStep uiPermissions={{ canView: true }} showAlert={vi.fn()} companyId="A" />
    );
    expect(container.textContent).toContain('Policy A');

    try {
      await renderQ(
        <SubLedgerPolicyStep uiPermissions={{ canView: true }} showAlert={vi.fn()} companyId="B" />
      );
      expect(container.textContent).not.toContain('Policy A');
    } finally {
      if (resolveB) {
        await act(async () => {
          resolveB([{ id: 22, name: 'Policy B' }]);
        });
        await flush();
      }
    }
    expect(container.textContent).toContain('Policy B');
  });

  it('F2: AccountingConfigModal does not cache failed lookups as successful empty results', async () => {
    const { default: AccountingConfigModal } = await import(
      '@/app/(admin)/accounting/accounting-configuration/modals/AccountingConfigModal.jsx'
    );
    mockCurrencyApi.getAll.mockRejectedValueOnce(new Error('Lookup failed'));
    mockUtilityApi.getUtils.mockResolvedValueOnce({ entity_types: ['PROJECT'] });

    await renderQ(
      <AccountingConfigModal show mode="create" companyId="A" onHide={vi.fn()} onSave={vi.fn()} />
    );
    await flush(6);

    const state = queryClient.getQueryState(['accounting-config-modal-lookups', 'A']);
    expect(state?.status).toBe('error');
  });

  it('F3: SubsidiaryEntityStep derives numeric pagination links from displayed response current_page', async () => {
    const { default: SubsidiaryEntityStep } = await import(
      '@/app/(admin)/accounting/accounting-configuration/steps/subsidiary/SubsidiaryEntityStep.jsx'
    );
    let resolvePage3;
    mockSubsidiaryApi.getAll
      .mockResolvedValueOnce({
        results: [{ id: 1, display_name: 'Entity P2' }],
        pagination: { current_page: '2', total_pages: 5, has_previous: true, has_next: true, total_count: 50 },
      })
      .mockImplementationOnce(() => new Promise((r) => { resolvePage3 = r; }));

    await renderQ(
      <SubsidiaryEntityStep uiPermissions={{ canView: true }} showAlert={vi.fn()} companyId="A" />
    );
    await flush(6);

    const tableBefore = container.querySelector('[data-testid="smart-table"]');
    expect(tableBefore?.dataset.currentPage).toBe('2');
    expect(tableBefore?.dataset.prevPage).toBe('1');
    expect(tableBefore?.dataset.nextPage).toBe('3');
    expect(container.textContent).toContain('Entity P2');

    try {
      await act(async () => {
        container.querySelector('[data-testid="next-page-btn"]').click();
      });
      await flush(4);

      expect(resolvePage3).toBeTypeOf('function');
      expect(mockSubsidiaryApi.getAll).toHaveBeenLastCalledWith('A', 20, 3);
      const tablePending = container.querySelector('[data-testid="smart-table"]');
      expect(tablePending?.dataset.currentPage).toBe('2');
      expect(tablePending?.dataset.prevPage).toBe('1');
      expect(tablePending?.dataset.nextPage).toBe('3');
    } finally {
      if (resolvePage3) {
        await act(async () => {
          resolvePage3({
            results: [{ id: 2, display_name: 'Entity P3' }],
            pagination: { current_page: '3', total_pages: 5, has_previous: true, has_next: true, total_count: 50 },
          });
        });
        await flush(4);
      }
    }

    const tableAfter = container.querySelector('[data-testid="smart-table"]');
    expect(tableAfter?.dataset.currentPage).toBe('3');
    expect(tableAfter?.dataset.prevPage).toBe('2');
    expect(tableAfter?.dataset.nextPage).toBe('4');
    expect(container.textContent).toContain('Entity P3');
  });

  it('F5: BankAccountModal returns fetched branches instead of discarding them via array.catch', async () => {
    const { default: BankAccountModal } = await import(
      '@/app/(admin)/accounting/bank-management/modals/BankAccountModal.jsx'
    );
    mockBankApi.getBranches.mockResolvedValueOnce({
      branches: [{ id: 101, branch_name: 'Gulshan Branch', branch_code: '001' }],
    });

    await renderQ(
      <BankAccountModal
        show
        mode="create"
        companyId="1"
        banks={[{ id: 9, name: 'City Bank' }]}
        account={{ bank: 9 }}
        onHide={vi.fn()}
        onSave={vi.fn()}
      />
    );
    await flush(6);
    const { default: fs } = await import('node:fs');
    const src = fs.readFileSync(
      'src/app/(admin)/accounting/bank-management/modals/BankAccountModal.jsx',
      'utf8'
    );
    expect(src).not.toMatch(/toArray\([^)]*\)\.catch\?\./);
  });

  it('F6: AccountDetailsModal clears or marks stale balances when a balance refetch fails', async () => {
    const { default: AccountDetailsModal } = await import(
      '@/app/(admin)/accounting/bank-management/modals/AccountDetailsModal.jsx'
    );
    mockBankApi.accounts.statusHistory.mockResolvedValueOnce([]);
    mockBankApi.accounts.glBalance
      .mockResolvedValueOnce({
        opening_balance: '1000',
        period_debit: '200',
        period_credit: '50',
        closing_balance: '1150',
      })
      .mockRejectedValueOnce(new Error('GL offline'));

    await renderQ(
      <AccountDetailsModal
        show
        account={{ id: 5, account_name: 'Main Bank' }}
        onHide={vi.fn()}
        showAlert={vi.fn()}
      />
    );
    await flush(6);
    expect(container.textContent).toContain('1150');

    await act(async () => {
      await queryClient.refetchQueries({ queryKey: ['bank-account-gl-balance', 5] });
    });
    await flush(6);

    expect(container.textContent).not.toContain('1150');
  });

  it('F7 & F9: AllocationModal keeps table mounted during background refetch and does not loop when initialAllocations is omitted', async () => {
    const { default: AllocationModal } = await import(
      '@/app/(admin)/accounting/payment-management/modals/AllocationModal.jsx'
    );
    let resolveRefetch;
    mockPaymentApi.payables.open
      .mockResolvedValueOnce({
        results: [{ id: 7, vendor_bill_id: 7, bill_no: 'VB-7', supplier: 1, supplier_name: 'Acme', outstanding_amount: 500 }],
      })
      .mockImplementationOnce(() => new Promise((r) => { resolveRefetch = r; }));

    await renderQ(
      <AllocationModal
        show
        companyId="1"
        supplierId="1"
        supplierName="Acme"
        onHide={vi.fn()}
        onApply={vi.fn()}
      />
    );
    await flush(6);
    expect(container.textContent).toContain('VB-7');

    try {
      queryClient.refetchQueries({ queryKey: ['payment-open-payables', '1', '1'] });
      await flush(3);
      expect(container.textContent).toContain('VB-7');
      const applyBtn = Array.from(container.querySelectorAll('button')).find((b) =>
        /Apply/i.test(b.textContent || '')
      );
      expect(applyBtn?.disabled).toBe(true);
    } finally {
      if (resolveRefetch) {
        await act(async () => {
          resolveRefetch({
            results: [{ id: 7, vendor_bill_id: 7, bill_no: 'VB-7', supplier: 1, supplier_name: 'Acme', outstanding_amount: 500 }],
          });
        });
        await flush();
      }
    }
  });

  it('F8: ReceiptModal falls back to bankAccounts prop when lookup fails or returns empty', async () => {
    const { default: ReceiptModal } = await import(
      '@/app/(admin)/accounting/receipt-management/modals/ReceiptModal.jsx'
    );
    mockReceiptApi.lookups.bankAccounts.mockRejectedValueOnce(new Error('Lookup down'));

    await renderQ(
      <ReceiptModal
        show
        companyId="1"
        bankAccounts={[{ id: 88, account_name: 'Fallback Bank' }]}
        onHide={vi.fn()}
        onSave={vi.fn()}
      />
    );
    await flush(6);
    expect(container.textContent).toContain('Fallback Bank');
  });

  it('F10: useCompanyFormData stays loading=false during background refetches', async () => {
    const { useCompanyFormData } = await import(
      '@/app/(admin)/accounting/voucher-management/utils/useCompanyFormData.js'
    );
    let resolveRefetch;
    mockVoucherUtilsApi.getCompanyCurrencies
      .mockResolvedValueOnce({ company_journals: [{ id: 1, name: 'JV' }], company_currency: [], company_fiscal_period: [] })
      .mockImplementationOnce(() => new Promise((r) => { resolveRefetch = r; }));

    let latest;
    function Harness() {
      latest = useCompanyFormData(vi.fn());
      React.useEffect(() => {
        latest.load('1');
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, []);
      return null;
    }

    await renderQ(<Harness />);
    await flush(6);
    expect(latest.loading).toBe(false);

    try {
      queryClient.refetchQueries({ queryKey: ['voucher-company-form-data', '1'] });
      await flush(3);
      expect(latest.loading).toBe(false);
    } finally {
      if (resolveRefetch) {
        await act(async () => {
          resolveRefetch({ company_journals: [{ id: 1, name: 'JV' }], company_currency: [], company_fiscal_period: [] });
        });
        await flush();
      }
    }
  });
});
