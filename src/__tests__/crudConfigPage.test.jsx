import React, { act } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { z } from 'zod';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let mockSearchParams = new URLSearchParams('company=comp-1');
const mockReplace = vi.fn();
const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: vi.fn() }),
  usePathname: () => '/sales-management/sales-configuration',
  useSearchParams: () => mockSearchParams,
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: ({ icon }) => <span data-icon={icon} />,
}));

vi.mock('@/components/ui/PageTitle', () => ({
  default: ({ title, subName, actions }) => (
    <div data-testid="page-title">
      <h1>{title}</h1>
      {subName && <span>{subName}</span>}
      {actions}
    </div>
  ),
}));

vi.mock('@/components/guards/ModuleGuard', () => ({
  default: ({ children, loading }) =>
    loading ? <div data-testid="guard-loading">Loading...</div> : <div data-testid="module-guard">{children}</div>,
}));

vi.mock('@/components/ui/LoadingComponent', () => ({
  default: ({ message }) => <div data-testid="loading-component">{message}</div>,
}));

vi.mock('@/components/modals/HistoryViewModal', () => ({
  default: ({ show, modelName }) =>
    show ? <div data-testid="model-history-modal">{modelName}</div> : null,
}));

vi.mock('@/components/modals/RecordHistoryModal', () => ({
  default: ({ show, modelName }) =>
    show ? <div data-testid="record-history-modal">{modelName}</div> : null,
}));

vi.mock('@/components/modals/ActionConfirmModal', () => ({
  default: ({ show, onConfirm, actionName }) =>
    show ? (
      <div data-testid="delete-confirm-modal">
        <button type="button" data-testid="confirm-delete-btn" onClick={onConfirm}>
          {actionName}
        </button>
      </div>
    ) : null,
}));

vi.mock('@/components/form/GlobalDropdown', () => ({
  default: ({ name, label, options = [], value = '', onChange, disabled, errorMessage }) => (
    <div data-testid={`dropdown-${name || 'company'}`}>
      {label && <label>{label}</label>}
      <select
        aria-label={label || name || 'company'}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.value)}
      >
        <option value="">--</option>
        {options.map((opt) => {
          const v = opt.value ?? opt.id ?? '';
          const l = opt.label ?? opt.company_name ?? opt.name ?? String(v);
          return (
            <option key={String(v)} value={String(v)}>
              {l}
            </option>
          );
        })}
      </select>
      {errorMessage && <div data-testid={`error-${name}`}>{errorMessage}</div>}
    </div>
  ),
}));

const mockCan = {
  view: true,
  create: true,
  update: true,
  delete: true,
  auditView: true,
  auditViewModel: true,
};

vi.mock('@/context/PermissionsStore', () => ({
  useFeaturePermissions: vi.fn(() => ({ loading: false, can: mockCan })),
  usePermissionStore: vi.fn(() => ({ getModuleCan: () => mockCan })),
}));

vi.mock('@/core/utils/toast', () => ({
  showToast: vi.fn(),
}));

import {
  CrudConfigPage,
  SENTINEL_UNCONFIGURED_ID,
  stripSentinelRecords,
  detectSentinelPlaceholder,
  isNotFoundConfigError,
  unwrapConfigRecord,
  unwrapConfigLookups,
  buildConfigLookupOptions,
  resolveFormConfigWithLookups,
  resolveConfigReadValue,
} from '@/core';
import { showToast } from '@/core/utils/toast';
import { useFeaturePermissions } from '@/context/PermissionsStore';

const flush = async (ticks = 4) => {
  for (let i = 0; i < ticks; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
};

describe('Phase 3.1 — Arch F Core Engine (CrudConfigPage)', () => {
  let container;
  let root;

  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams('company=comp-1');
    useFeaturePermissions.mockReturnValue({ loading: false, can: { ...mockCan } });
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  const mount = async (element) => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: 0 },
        mutations: { retry: false },
      },
    });
    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>{element}</QueryClientProvider>
      );
    });
    await flush();
    return queryClient;
  };

  describe('Pure Config Helpers', () => {
    it('detects and strips -1 sentinel placeholders across array, paginated, and pre-flagged payloads', () => {
      expect(SENTINEL_UNCONFIGURED_ID).toBe('-1');
      const stripped = stripSentinelRecords([
        { id: '-1', name: 'No Accounting Config' },
        { id: '10', code: '4000', name: 'Sales Revenue' },
      ]);
      expect(stripped.hasSentinel).toBe(true);
      expect(stripped.items).toHaveLength(1);
      expect(stripped.items[0].id).toBe('10');

      expect(
        detectSentinelPlaceholder({ accounts: { results: [{ id: -1, name: 'Placeholder' }] } })
      ).toBe(true);
      expect(detectSentinelPlaceholder({ noAccountingConfig: true })).toBe(true);
      expect(detectSentinelPlaceholder({ accountsPlaceholder: true })).toBe(true);
      expect(detectSentinelPlaceholder({ accounts: [{ id: '1', name: 'Cash' }] })).toBe(false);

      const unwrapped = unwrapConfigLookups({
        data: { accounts: [{ id: '-1', name: 'Unconfigured' }, { id: '2', code: '1000', name: 'Cash' }] },
      });
      expect(unwrapped.accounts).toEqual([{ id: '2', code: '1000', name: 'Cash' }]);
      expect(unwrapped.accountsPlaceholder).toBe(true);
      expect(unwrapped.noAccountingConfig).toBe(true);
    });

    it('detects 404 (and optional 400) config-not-initialized errors', () => {
      expect(isNotFoundConfigError({ status: 404 })).toBe(true);
      expect(isNotFoundConfigError({ response: { status: 404 } })).toBe(true);
      expect(isNotFoundConfigError(new Error('Configuration does not exist'))).toBe(true);
      expect(isNotFoundConfigError({ status: 400 })).toBe(false);
      expect(isNotFoundConfigError({ status: 400 }, { treat400AsEmpty: true })).toBe(true);
      expect(isNotFoundConfigError({ status: 500 })).toBe(false);
    });

    it('unwraps singleton config records from { data }, flat object, single-item array, or null', () => {
      expect(unwrapConfigRecord({ data: { id: 1, sales_journal: 2 } })).toEqual({
        id: 1,
        sales_journal: 2,
      });
      expect(unwrapConfigRecord([{ pk: 9, currency: 'BDT' }])).toEqual({
        pk: 9,
        currency: 'BDT',
      });
      expect(unwrapConfigRecord({ data: null })).toBeNull();
      expect(unwrapConfigRecord([])).toBeNull();
      expect(unwrapConfigRecord({})).toBeNull();
    });

    it('builds System B lookup options (with account_rules filtering) and resolves read values', () => {
      const lookups = {
        accounts: [
          { id: 1, code: '4000', name: 'Sales Revenue', account_type: 'INCOME' },
          { id: 2, code: '1200', name: 'Accounts Receivable', account_type: 'ASSET' },
        ],
        account_rules: { default_revenue_account: ['INCOME'] },
        journals: [{ id: 5, name: 'Sales Journal', category: 'SALES' }],
        cost_centers: [{ id: 8, cost_center_name: 'HQ' }],
        warehouses: [{ id: 3, code: 'WH-1', name: 'Main Plant' }],
        bank_accounts: [{ id: 9, account_name: 'Payroll Bank', account_number: '001122' }],
      };

      const revOpts = buildConfigLookupOptions(lookups, {
        name: 'default_revenue_account',
        lookupKind: 'account',
      });
      expect(revOpts).toHaveLength(1);
      expect(revOpts[0]).toMatchObject({ value: '1', label: '4000 - Sales Revenue' });

      expect(buildConfigLookupOptions(lookups, { name: 'j', lookupKind: 'journal' })[0].label).toBe(
        'Sales Journal (SALES)'
      );
      expect(buildConfigLookupOptions(lookups, { name: 'c', lookupKind: 'costCenter' })[0].label).toBe('HQ');
      expect(buildConfigLookupOptions(lookups, { name: 'w', lookupKind: 'warehouse' })[0].label).toBe(
        'WH-1 - Main Plant'
      );
      expect(buildConfigLookupOptions(lookups, { name: 'b', lookupKind: 'bankAccount' })[0].label).toBe(
        'Payroll Bank (001122)'
      );

      expect(
        resolveConfigReadValue(
          { name: 'default_revenue_account', type: 'dropdown' },
          { default_revenue_account: '1' },
          { lookups, options: revOpts }
        )
      ).toBe('4000 - Sales Revenue');

      expect(
        resolveConfigReadValue(
          { name: 'spend_accounts', type: 'searchableCheckboxList' },
          { spend_accounts: ['1', '2'], spend_accounts_names: ['4000 - Sales Revenue', '1200 - AR'] }
        )
      ).toBe('4000 - Sales Revenue, 1200 - AR');

      expect(
        resolveConfigReadValue({ name: 'enabled', type: 'switch' }, { enabled: true })
      ).toBe('Yes');

      const enriched = resolveFormConfigWithLookups(
        {
          sections: [
            {
              title: 'Accounts',
              fields: [{ name: 'default_revenue_account', type: 'dropdown', lookupKind: 'account' }],
            },
          ],
        },
        { lookups }
      );
      expect(enriched.sections[0].fields[0].options).toHaveLength(1);
    });
  });

  describe('Interactive CrudConfigPage Lifecycle', () => {
    const sampleConfig = {
      featureName: 'sales-configuration',
      title: 'Sales Configuration',
      subName: 'Sales Management',
      modelName: 'Sales Configuration',
      companyParamKey: 'company',
    };

    const sampleSchema = z.object({
      default_revenue_account: z.string().min(1, 'Default Sales Revenue is required.'),
      quotation_validity_days: z.union([z.string(), z.number()]).optional().default('30'),
      vat_registration_no: z.string().optional().default(''),
    });

    const sampleFormConfig = {
      schema: sampleSchema,
      defaultValues: {
        default_revenue_account: '',
        quotation_validity_days: '30',
        vat_registration_no: '',
      },
      sections: [
        {
          key: 'revenue',
          title: 'Revenue & Controls',
          icon: 'solar:graph-up-broken',
          fields: [
            {
              name: 'default_revenue_account',
              label: 'Default Sales Revenue',
              type: 'dropdown',
              lookupKind: 'account',
              required: true,
              col: 6,
            },
            {
              name: 'quotation_validity_days',
              label: 'Quotation Validity (days)',
              type: 'number',
              col: 3,
            },
            {
              name: 'vat_registration_no',
              label: 'Seller BIN',
              type: 'text',
              col: 3,
            },
          ],
        },
      ],
    };

    const companies = [{ id: 'comp-1', company_name: 'Acme Ltd' }];

    const baseLookups = {
      data: {
        accounts: [{ id: 101, code: '4000', name: 'Sales Revenue', account_type: 'INCOME' }],
      },
    };

    it('renders View mode for saved config, toggles Edit/Cancel, validates via Zod, and saves via api.save', async () => {
      const api = {
        getCompanies: vi.fn().mockResolvedValue({ companies }),
        fetch: vi.fn().mockResolvedValue({
          data: {
            id: 55,
            default_revenue_account: '101',
            default_revenue_account_name: '4000 - Sales Revenue',
            quotation_validity_days: '45',
            vat_registration_no: 'BIN-999',
          },
        }),
        lookups: vi.fn().mockResolvedValue(baseLookups),
        save: vi.fn().mockResolvedValue({ data: { id: 55 } }),
        modelHistory: vi.fn().mockResolvedValue([]),
        getHistory: vi.fn().mockResolvedValue([]),
      };

      await mount(
        <CrudConfigPage
          config={sampleConfig}
          api={api}
          formConfig={sampleFormConfig}
          companies={companies}
        />
      );

      // Starts in View mode with Configured badge and resolved labels
      expect(container.textContent).toContain('Configured');
      expect(container.textContent).toContain('4000 - Sales Revenue');
      expect(container.textContent).toContain('BIN-999');

      // Open Model History modal
      const modelHistoryBtn = Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Model History')
      );
      expect(modelHistoryBtn).toBeTruthy();
      await act(async () => {
        modelHistoryBtn.click();
      });
      expect(container.querySelector('[data-testid="model-history-modal"]')).toBeTruthy();

      // Switch to Edit mode
      const editBtn = Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Edit Configuration')
      );
      await act(async () => {
        editBtn.click();
      });
      expect(container.textContent).toContain('Save Configuration');

      // Cancel returns cleanly to View mode
      const cancelBtn = Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Cancel')
      );
      await act(async () => {
        cancelBtn.click();
      });
      expect(container.textContent).toContain('Edit Configuration');

      // Re-enter Edit mode and submit valid form
      const editBtnAgain = Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Edit Configuration')
      );
      await act(async () => {
        editBtnAgain.click();
      });

      const formEl = container.querySelector('form');
      await act(async () => {
        formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      });
      await flush();

      expect(api.save).toHaveBeenCalledTimes(1);
      expect(api.save).toHaveBeenCalledWith(
        expect.objectContaining({
          company: 'comp-1',
          default_revenue_account: '101',
          vat_registration_no: 'BIN-999',
        })
      );
      expect(showToast).toHaveBeenCalledWith(
        'Sales Configuration saved successfully.',
        'success'
      );
    });

    it('gracefully handles 404 init state: auto-enters setup mode and blocks invalid Zod submit', async () => {
      const err404 = Object.assign(new Error('Not Found'), { status: 404 });
      const api = {
        getCompanies: vi.fn().mockResolvedValue({ companies }),
        getConfig: vi.fn().mockRejectedValue(err404),
        lookups: vi.fn().mockResolvedValue(baseLookups),
        setConfig: vi.fn().mockResolvedValue({ id: 1 }),
      };

      await mount(
        <CrudConfigPage
          config={sampleConfig}
          api={api}
          formConfig={sampleFormConfig}
          companies={companies}
        />
      );

      expect(container.textContent).toContain('Not Configured');
      expect(container.textContent).toContain('Save Configuration');

      // Submit empty required field -> Zod blocks API call
      const formEl = container.querySelector('form');
      await act(async () => {
        formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      });
      await flush();

      expect(api.setConfig).not.toHaveBeenCalled();
      expect(container.textContent).toContain('Default Sales Revenue is required.');
    });

    it('supports autoEnterEditOnEmpty={false} empty CTA state and read-only RBAC', async () => {
      useFeaturePermissions.mockReturnValue({
        loading: false,
        can: { view: true, create: false, update: false, delete: false },
      });
      const err404 = Object.assign(new Error('Not Found'), { status: 404 });
      const api = {
        getCompanies: vi.fn().mockResolvedValue({ companies }),
        getConfig: vi.fn().mockRejectedValue(err404),
        lookups: vi.fn().mockResolvedValue(baseLookups),
        save: vi.fn(),
      };

      await mount(
        <CrudConfigPage
          config={sampleConfig}
          api={api}
          formConfig={sampleFormConfig}
          companies={companies}
          autoEnterEditOnEmpty={false}
        />
      );

      expect(container.textContent).toContain('No Sales Configuration');
      expect(container.textContent).not.toContain('Initialize Configuration');
      expect(container.textContent).not.toContain('Save Configuration');
    });

    it('renders -1 sentinel warning banner and blocks save when blockSaveOnSentinel is true', async () => {
      const err400 = Object.assign(new Error('No config'), { status: 400 });
      const api = {
        getCompanies: vi.fn().mockResolvedValue({ companies }),
        getConfig: vi.fn().mockRejectedValue(err400),
        lookups: vi.fn().mockResolvedValue({
          data: {
            accounts: [{ id: '-1', name: 'Accounting Configuration Not Set' }],
          },
        }),
        setConfig: vi.fn(),
      };

      await mount(
        <CrudConfigPage
          config={sampleConfig}
          api={api}
          formConfig={sampleFormConfig}
          companies={companies}
          treat400AsEmpty={true}
          blockSaveOnSentinel={true}
        />
      );

      const alertEl = container.querySelector('[data-testid="config-sentinel-alert"]');
      expect(alertEl).toBeTruthy();
      expect(alertEl.textContent).toContain('not initialized');

      const saveBtn = Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Save Configuration')
      );
      expect(saveBtn.disabled).toBe(true);
    });

    it('renders extraTabs via CrudTabs, supports embedded mode, and handles optional delete', async () => {
      const api = {
        getConfig: vi.fn().mockResolvedValue({
          id: 77,
          default_revenue_account: '101',
          default_revenue_account_name: '4000 - Sales Revenue',
        }),
        lookups: vi.fn().mockResolvedValue(baseLookups),
        save: vi.fn().mockResolvedValue({ id: 77 }),
        delete: vi.fn().mockResolvedValue(null),
      };

      const ExtraMapTab = ({ companyId, record }) => (
        <div data-testid="extra-map-tab">
          Map for {companyId} / #{record?.id}
        </div>
      );

      await mount(
        <CrudConfigPage
          config={sampleConfig}
          api={api}
          formConfig={sampleFormConfig}
          embedded={true}
          companyId="comp-embed"
          allowDelete={true}
          defaultTabKey="defaults"
          defaultTabLabel="Account Defaults"
          extraTabs={[
            {
              key: 'components',
              label: 'Component Map',
              icon: 'solar:layers-minimalistic-broken',
              badge: 3,
              component: ExtraMapTab,
            },
          ]}
        />
      );

      // Embedded mode omits PageTitle and ModuleGuard
      expect(container.querySelector('[data-testid="page-title"]')).toBeNull();
      expect(container.querySelector('[data-testid="module-guard"]')).toBeNull();

      // Both tabs render
      expect(container.textContent).toContain('Account Defaults');
      expect(container.textContent).toContain('Component Map');

      // Delete flow works cleanly
      const deleteBtn = Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Delete')
      );
      expect(deleteBtn).toBeTruthy();
      await act(async () => {
        deleteBtn.click();
      });
      const confirmBtn = container.querySelector('[data-testid="confirm-delete-btn"]');
      expect(confirmBtn).toBeTruthy();
      await act(async () => {
        confirmBtn.click();
      });
      await flush();

      expect(api.delete).toHaveBeenCalledWith(77);
      expect(showToast).toHaveBeenCalledWith(
        'Sales Configuration deleted successfully.',
        'success'
      );
    });
  });
});
