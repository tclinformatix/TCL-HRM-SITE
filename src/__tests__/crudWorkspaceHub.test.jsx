// @vitest-environment jsdom
import React, { act, useEffect, useState } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';

import {
  CrudWorkspaceHub,
  useWorkspaceScope,
  normalizeWorkspaceTabs,
  collectWorkspaceFeatureConfig,
  buildFeatureCanMap,
  toUiPermissions,
  filterPermittedWorkspaceTabs,
  resolveWorkspaceTabState,
  buildWorkspaceTabUrl,
} from '@/core';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const navState = {
  pathname: '/accounting/bank-management',
  search: '',
  replace: vi.fn(),
  push: vi.fn(),
};

const permState = {
  permissions: {},
  loading: false,
  isSuperUser: false,
};

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: navState.replace,
    push: navState.push,
    back: vi.fn(),
  }),
  usePathname: () => navState.pathname,
  useSearchParams: () => new URLSearchParams(navState.search),
}));

vi.mock('@/hooks/usePermissions', () => ({
  useBulkPagePermissions: vi.fn(() => ({
    permissions: permState.permissions,
    loading: permState.loading,
    hasPermission: (feat, actName) =>
      Boolean(permState.isSuperUser || permState.permissions?.[feat]?.[actName]),
    isSuperUser: permState.isSuperUser,
  })),
}));

vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: ({ icon, className }) => (
    <span data-icon={icon} className={className} />
  ),
}));

vi.mock('@/components/ui/PageTitle', () => ({
  default: ({ title, subName, actions }) => (
    <div data-testid="mock-page-title">
      <span>{subName}</span>
      <h1>{title}</h1>
      <div>{actions}</div>
    </div>
  ),
}));

vi.mock('@/components/ui/LoadingComponent', () => ({
  default: ({ message }) => <div data-testid="mock-loading">{message}</div>,
}));

vi.mock('@/components/guards/AccessDeniedView', () => ({
  default: ({ featureName }) => (
    <div data-testid="mock-access-denied">Denied: {featureName}</div>
  ),
}));

vi.mock('@/components/ui/FilterContainer', () => ({
  default: ({ children }) => <div data-testid="mock-filter-container">{children}</div>,
}));

vi.mock('@/components/form/GlobalDropdown', () => ({
  default: ({ options = [], value = '', onChange, label }) => (
    <select
      aria-label={label || 'Company'}
      data-testid="mock-company-dropdown"
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
    >
      <option value="">-- Select --</option>
      {options.map((opt) => (
        <option key={opt.id || opt.value} value={String(opt.id ?? opt.value)}>
          {opt.company_name || opt.name || opt.label}
        </option>
      ))}
    </select>
  ),
}));

vi.mock('@/guidance/anchor', () => ({
  guideAnchor: (id) => (id ? { 'data-guide': id } : {}),
}));

describe('Architecture E Core Engine — workspaceHelpers (Pure Unit Tests)', () => {
  it('normalizes 1-level and 2-level tabs (supporting legacy eventKey and children)', () => {
    const normalized = normalizeWorkspaceTabs([
      {
        eventKey: 'billing',
        label: 'Billing',
        children: [
          { key: 'ipc', label: 'Client IPC', feature: 'construction-billing' },
          { eventKey: 'ra', label: 'Subcontractor RA', feature: 'construction-billing' },
        ],
      },
      { key: 'vo', label: 'Variations', config: { featureName: 'construction-vo' } },
    ]);

    expect(normalized).toHaveLength(2);
    expect(normalized[0].key).toBe('billing');
    expect(normalized[0].subTabs.map((s) => s.key)).toEqual(['ipc', 'ra']);
    expect(normalized[1].feature).toBe('construction-vo');
  });

  it('collects a single deduplicated multi-feature config across 1- & 2-level tabs', () => {
    const cfg = collectWorkspaceFeatureConfig(
      [
        {
          key: 'billing',
          subTabs: [
            { key: 'ipc', feature: 'construction-billing', permissions: ['certify'] },
            { key: 'revrec', feature: 'construction-billing', permissions: ['post', 'reverse'] },
          ],
        },
        { key: 'wip', feature: 'wip', permission: 'view' },
      ],
      { config: { featureName: 'construction-contract', listPermissions: ['view', 'approve'] } }
    );

    expect(Object.keys(cfg).sort()).toEqual([
      'construction-billing',
      'construction-contract',
      'wip',
    ]);
    expect(cfg['construction-billing']).toContain('certify');
    expect(cfg['construction-billing']).toContain('post');
    expect(cfg['construction-billing']).toContain('reverse');
    expect(cfg['construction-contract']).toContain('approve');
  });

  it('builds aliased canByFeature maps and legacy uiPermissions adapters', () => {
    const map = buildFeatureCanMap(
      {
        'bank-management': { view: true, create: true, 'audit-view': true, delete: false },
      },
      { 'bank-management': ['view', 'create', 'delete', 'audit-view', 'audit-view-model'] }
    );

    expect(map['bank-management'].view).toBe(true);
    expect(map['bank-management'].auditView).toBe(true);
    expect(map['bank-management'].audit_view).toBe(true);
    expect(map['bank-management'].delete).toBe(false);

    const ui = toUiPermissions(map['bank-management']);
    expect(ui.canView).toBe(true);
    expect(ui.canCreate).toBe(true);
    expect(ui.canDelete).toBe(false);
    expect(ui.canAuditView).toBe(true);
    expect(ui.canAuditViewModel).toBe(false);
  });

  it('hides unauthorized tabs and auto-hides parent groups whose subTabs are all forbidden', () => {
    const tabs = [
      { key: 'banks', label: 'Banks', feature: 'banks' },
      {
        key: 'billing',
        label: 'Billing',
        subTabs: [
          { key: 'ipc', label: 'IPC', feature: 'ipc' },
          { key: 'ra', label: 'RA', feature: 'ra' },
        ],
      },
      {
        key: 'site',
        label: 'Site',
        subTabs: [
          { key: 'dpr', label: 'DPR', feature: 'dpr' },
          { key: 'equip', label: 'Equipment', feature: 'equip' },
        ],
      },
    ];

    const canByFeature = {
      banks: { view: true },
      ipc: { view: false },
      ra: { view: false },
      dpr: { view: true },
      equip: { view: false },
    };

    const permitted = filterPermittedWorkspaceTabs(tabs, { canByFeature });
    expect(permitted.map((t) => t.key)).toEqual(['banks', 'site']);
    expect(permitted[1].subTabs.map((s) => s.key)).toEqual(['dpr']);
  });

  it('resolves valid 2-level state and flags redirects for invalid or unauthorized URLs', () => {
    const permittedTabs = normalizeWorkspaceTabs([
      {
        key: 'billing',
        defaultSubTab: 'ra',
        subTabs: [
          { key: 'ipc', label: 'IPC' },
          { key: 'ra', label: 'RA' },
        ],
      },
      { key: 'vo', label: 'VO' },
    ]);

    const valid = resolveWorkspaceTabState({
      permittedTabs,
      urlTab: 'billing',
      urlSubTab: 'ipc',
    });
    expect(valid.activeTab).toBe('billing');
    expect(valid.activeSubTab).toBe('ipc');
    expect(valid.needsTabRedirect).toBe(false);
    expect(valid.needsSubTabRedirect).toBe(false);

    const bad = resolveWorkspaceTabState({
      permittedTabs,
      urlTab: 'forbidden',
      urlSubTab: 'bogus',
    });
    expect(bad.activeTab).toBe('billing');
    expect(bad.activeSubTab).toBe('ra');
    expect(bad.needsTabRedirect).toBe(true);
    expect(bad.needsSubTabRedirect).toBe(true);
  });

  it('builds URLs preserving scope params, clearing stale filters, and supporting cross-tab deep links', () => {
    const url = buildWorkspaceTabUrl({
      pathname: '/accounting/bank-management',
      currentSearch: '?company=42&tab=banks&page=3&search=abc',
      tabKey: 'tab',
      subTabKey: 'sub_tab',
      nextTab: 'accounts',
      nextSubTab: '',
      preserveParams: ['company'],
      extraParams: { bank: '7', page: '1' },
    });

    expect(url).toBe('/accounting/bank-management?company=42&tab=accounts&bank=7&page=1');

    const subUrl = buildWorkspaceTabUrl({
      pathname: '/planning-forecasting/construction',
      currentSearch: '?company=9&tab=billing&sub_tab=ipc&page=2',
      nextTab: 'billing',
      nextSubTab: 'revrec',
      preserveParams: ['company'],
    });
    expect(subUrl).toBe('/planning-forecasting/construction?company=9&tab=billing&sub_tab=revrec');
  });
});

describe('Architecture E Core Engine — CrudWorkspaceHub & useWorkspaceScope (UI Integration)', () => {
  let container;
  let root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    navState.pathname = '/accounting/bank-management';
    navState.search = '';
    navState.replace = vi.fn((nextUrl) => {
      const idx = nextUrl.indexOf('?');
      navState.search = idx >= 0 ? nextUrl.slice(idx) : '';
      window.history.replaceState({}, '', nextUrl);
    });
    navState.push = vi.fn();
    window.history.replaceState({}, '', '/accounting/bank-management');
    permState.permissions = {};
    permState.loading = false;
    permState.isSuperUser = false;
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
    vi.clearAllMocks();
  });

  it('throws outside CrudWorkspaceHub unless { optional: true } is passed', () => {
    function SafeProbe() {
      const ctx = useWorkspaceScope({ optional: true });
      return <div data-testid="safe-probe">{ctx === null ? 'NULL_OK' : 'HAS_CTX'}</div>;
    }

    act(() => {
      root.render(<SafeProbe />);
    });
    expect(container.querySelector('[data-testid="safe-probe"]').textContent).toBe('NULL_OK');

    function UnsafeProbe() {
      useWorkspaceScope();
      return null;
    }
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => {
      act(() => {
        root.render(<UnsafeProbe />);
      });
    }).toThrow(/Must be called inside a <CrudWorkspaceHub>/);
    errSpy.mockRestore();
  });

  it('renders AccessDeniedView when all declared hub features are denied', () => {
    permState.permissions = {
      'bank-management': { view: false },
      'bank-accounts': { view: false },
    };

    const Dummy = () => <div>Body</div>;

    act(() => {
      root.render(
        <CrudWorkspaceHub
          title="Bank Management"
          tabs={[
            { key: 'banks', label: 'Banks', feature: 'bank-management', component: Dummy },
            { key: 'accounts', label: 'Accounts', feature: 'bank-accounts', component: Dummy },
          ]}
        />
      );
    });

    expect(container.querySelector('[data-testid="mock-access-denied"]').textContent).toContain(
      'Bank Management'
    );
  });

  it('enforces combined multi-feature RBAC, hides unauthorized tabs, and redirects forbidden deep links', () => {
    navState.search = '?tab=banks';
    window.history.replaceState({}, '', '/accounting/bank-management?tab=banks');

    permState.permissions = {
      'bank-management': { view: false },
      'bank-accounts': { view: true, create: true },
    };

    function AccountsView() {
      const { can, activeTab } = useWorkspaceScope();
      return (
        <div data-testid="accounts-pane">
          tab={activeTab};create={String(can.create)}
        </div>
      );
    }
    const BanksView = () => <div data-testid="banks-pane">Banks</div>;

    act(() => {
      root.render(
        <CrudWorkspaceHub
          title="Bank Management"
          tabs={[
            { key: 'banks', label: 'Banks', feature: 'bank-management', component: BanksView },
            { key: 'accounts', label: 'Bank Accounts', feature: 'bank-accounts', component: AccountsView },
          ]}
        />
      );
    });

    expect(container.querySelector('[data-testid="banks-pane"]')).toBeNull();
    expect(container.querySelector('[data-testid="accounts-pane"]').textContent).toBe(
      'tab=accounts;create=true'
    );
    expect(navState.replace).toHaveBeenCalledWith(
      '/accounting/bank-management?tab=accounts',
      { scroll: false }
    );
  });

  it('keeps active tab mounted (zero React remount bug) when company scope changes and supports cross-tab navigateTab', async () => {
    let mountCount = 0;

    function StatefulBanksTab() {
      const { companyId, navigateTab } = useWorkspaceScope();
      const [localNote, setLocalNote] = useState('initial');

      useEffect(() => {
        mountCount += 1;
      }, []);

      return (
        <div data-testid="stateful-banks">
          <span data-testid="company-readout">{companyId}</span>
          <span data-testid="local-note">{localNote}</span>
          <button
            type="button"
            data-testid="set-note-btn"
            onClick={() => setLocalNote('edited-by-user')}
          >
            Edit Note
          </button>
          <button
            type="button"
            data-testid="jump-accounts-btn"
            onClick={() => navigateTab('accounts', { params: { bank: '77' } })}
          >
            Open Accounts
          </button>
        </div>
      );
    }

    const AccountsTab = () => <div data-testid="accounts-tab">Accounts</div>;

    const companies = [
      { id: '1', company_name: 'Alpha Ltd' },
      { id: '2', company_name: 'Beta Corp' },
    ];

    const tabs = [
      { key: 'banks', label: 'Banks', component: StatefulBanksTab },
      { key: 'accounts', label: 'Accounts', component: AccountsTab },
    ];

    await act(async () => {
      root.render(
        <CrudWorkspaceHub
          title="Bank Management"
          skipPermissions
          companyScope={{ companies, autoSelectFirst: true, syncUrl: true }}
          tabs={tabs}
        />
      );
    });

    expect(mountCount).toBe(1);
    expect(container.querySelector('[data-testid="company-readout"]').textContent).toBe('1');

    // Mutate local state inside the tab
    await act(async () => {
      container.querySelector('[data-testid="set-note-btn"]').click();
    });
    expect(container.querySelector('[data-testid="local-note"]').textContent).toBe(
      'edited-by-user'
    );

    // Switch company in the hub scope bar -> tab MUST NOT remount!
    const select = container.querySelector('[data-testid="mock-company-dropdown"]');
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLSelectElement.prototype,
        'value'
      ).set;
      setter.call(select, '2');
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });

    expect(mountCount).toBe(1);
    expect(container.querySelector('[data-testid="company-readout"]').textContent).toBe('2');
    expect(container.querySelector('[data-testid="local-note"]').textContent).toBe(
      'edited-by-user'
    );

    // Cross-tab jump with carried filter params
    await act(async () => {
      container.querySelector('[data-testid="jump-accounts-btn"]').click();
    });
    expect(navState.replace).toHaveBeenLastCalledWith(
      '/accounting/bank-management?company=2&tab=accounts&bank=77',
      { scroll: false }
    );
  });

  it('supports 2-level ?tab=&sub_tab= hierarchical workspace navigation', async () => {
    navState.pathname = '/planning-forecasting/construction';
    navState.search = '?company=5&tab=billing&sub_tab=ipc';
    window.history.replaceState(
      {},
      '',
      '/planning-forecasting/construction?company=5&tab=billing&sub_tab=ipc'
    );

    const IpcPane = () => <div data-testid="pane-ipc">IPC Pane</div>;
    const RaPane = () => <div data-testid="pane-ra">RA Pane</div>;
    const VoPane = () => <div data-testid="pane-vo">VO Pane</div>;

    const tabs = [
      {
        key: 'billing',
        label: 'Billing',
        subTabs: [
          { key: 'ipc', label: 'Client IPC', component: IpcPane },
          { key: 'ra', label: 'Subcontractor RA', component: RaPane },
        ],
      },
      { key: 'vo', label: 'Variations', component: VoPane },
    ];

    await act(async () => {
      root.render(
        <CrudWorkspaceHub
          title="Construction & WIP"
          skipPermissions
          tabs={tabs}
        />
      );
    });

    expect(container.querySelector('[data-testid="workspace-sub-tabs"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="pane-ipc"]')).not.toBeNull();

    // Click 2nd-level sub-tab "Subcontractor RA"
    const subLinks = container.querySelectorAll(
      '[data-testid="workspace-sub-tabs"] .nav-link'
    );
    await act(async () => {
      subLinks[1].click();
    });

    expect(navState.replace).toHaveBeenLastCalledWith(
      '/planning-forecasting/construction?company=5&tab=billing&sub_tab=ra',
      { scroll: false }
    );

    // Switch top-level tab to "Variations" -> clears sub_tab cleanly
    const topLinks = container.querySelectorAll(
      '[data-testid="workspace-primary-tabs"] .nav-link'
    );
    await act(async () => {
      topLinks[1].click();
    });

    expect(navState.replace).toHaveBeenLastCalledWith(
      '/planning-forecasting/construction?company=5&tab=vo',
      { scroll: false }
    );
  });

  it('shows Select a Company placeholder when companyScope.required is true and no company is selected', async () => {
    const Body = () => <div data-testid="should-not-render">Hidden</div>;

    await act(async () => {
      root.render(
        <CrudWorkspaceHub
          title="Receivables"
          skipPermissions
          companyScope={{
            companies: [
              { id: '1', company_name: 'Co A' },
              { id: '2', company_name: 'Co B' },
            ],
            autoSelectFirst: false,
            autoSelectSingle: false,
            required: true,
          }}
          tabs={[{ key: 'ageing', label: 'Ageing', component: Body }]}
        />
      );
    });

    expect(container.querySelector('[data-testid="workspace-select-company"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="should-not-render"]')).toBeNull();
  });

  it('hides the company filter bar when only one company exists and auto-selects it internally', async () => {
    const Body = ({ companyId }) => <div data-testid="single-co-body">{companyId}</div>;

    await act(async () => {
      root.render(
        <CrudWorkspaceHub
          title="Accounting Setup"
          skipPermissions
          companyScope={{
            companies: [{ id: '42', company_name: 'Only Co' }],
            autoSelectFirst: true,
            autoSelectSingle: true,
            required: true,
            showSelector: true,
          }}
          tabs={[{ key: 'overview', label: 'Setup Overview', component: Body }]}
        />
      );
    });

    expect(container.querySelector('[data-testid="workspace-scope-bar"]')).toBeNull();
    expect(container.querySelector('[data-testid="single-co-body"]')?.textContent).toBe('42');
  });

  it('keeps the company selector visible for a single company when manual selection is required', async () => {
    const Body = () => <div data-testid="should-stay-hidden">Hidden</div>;

    await act(async () => {
      root.render(
        <CrudWorkspaceHub
          title="Manual Single Co"
          skipPermissions
          companyScope={{
            companies: [{ id: '42', company_name: 'Only Co' }],
            autoSelectFirst: false,
            autoSelectSingle: false,
            required: true,
            showSelector: true,
          }}
          tabs={[{ key: 'overview', label: 'Overview', component: Body }]}
        />
      );
    });

    expect(container.querySelector('[data-testid="workspace-select-company"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="workspace-scope-bar"]')).not.toBeNull();
  });

  it('keeps the company selector visible for an optional clearable single-company scope', async () => {
    const Body = ({ companyId }) => <div data-testid="clearable-single-body">{companyId || 'NONE'}</div>;

    await act(async () => {
      root.render(
        <CrudWorkspaceHub
          title="Clearable Single Co"
          skipPermissions
          companyScope={{
            companies: [{ id: '42', company_name: 'Only Co' }],
            autoSelectFirst: true,
            autoSelectSingle: true,
            required: false,
            isClearable: true,
            showSelector: true,
          }}
          tabs={[{ key: 'overview', label: 'Overview', component: Body }]}
        />
      );
    });

    expect(container.querySelector('[data-testid="workspace-scope-bar"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="clearable-single-body"]')?.textContent).toBe('42');
  });
});
