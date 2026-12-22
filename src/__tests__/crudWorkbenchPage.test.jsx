// @vitest-environment jsdom
import React, { act } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';

import {
  CrudWorkbenchPage,
  useWorkbenchScope,
} from '@/core';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const navState = {
  pathname: '/sales-management/collections',
  search: '',
  replace: vi.fn(),
  push: vi.fn(),
};

const permState = {
  permissions: {},
  loading: false,
  isSuperUser: false,
};

let cachedSearchStr = null;
let cachedSearchParams = new URLSearchParams('');
const getStableSearchParams = () => {
  if (cachedSearchStr !== navState.search) {
    cachedSearchStr = navState.search;
    cachedSearchParams = new URLSearchParams(navState.search);
  }
  return cachedSearchParams;
};

const mockRouter = {
  replace: (...args) => navState.replace(...args),
  push: (...args) => navState.push(...args),
  back: vi.fn(),
};

vi.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
  usePathname: () => navState.pathname,
  useSearchParams: () => getStableSearchParams(),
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
  default: ({ icon, className }) => <span data-icon={icon} className={className} />,
}));

vi.mock('@/components/ui/PageTitle', () => ({
  default: ({ title, subName, children }) => (
    <div data-testid="mock-page-title">
      <span>{subName}</span>
      <h1>{title}</h1>
      <div>{children}</div>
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
  default: ({ children, actions }) => (
    <div data-testid="mock-filter-container">
      {actions}
      {children}
    </div>
  ),
}));

vi.mock('@/components/form/GlobalDropdown', () => ({
  default: ({ options = [], value = '', onChange, label }) => (
    <select
      aria-label={label || 'Company'}
      data-testid="mock-company-dropdown"
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
    >
      <option value="">Select</option>
      {options.map((o) => (
        <option key={o.id ?? o.value} value={String(o.id ?? o.value)}>
          {o.company_name || o.name || o.label}
        </option>
      ))}
    </select>
  ),
}));

describe('CrudWorkbenchPage (Architecture H Core Engine)', () => {
  let container;
  let root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    navState.search = '';
    navState.replace.mockReset();
    navState.push.mockReset();
    permState.permissions = {};
    permState.loading = false;
    permState.isSuperUser = false;
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  const renderWorkbench = async (ui) => {
    await act(async () => {
      root.render(ui);
    });
  };

  it('renders LoadingComponent while permissions are loading', async () => {
    permState.loading = true;
    await renderWorkbench(
      <CrudWorkbenchPage
        config={{ featureName: 'collections', title: 'Collections', subName: 'Sales' }}
      >
        <div>Canvas</div>
      </CrudWorkbenchPage>
    );
    expect(container.querySelector('[data-testid="mock-loading"]')?.textContent).toContain(
      'Checking permissions'
    );
    expect(container.textContent).not.toContain('Canvas');
  });

  it('fails closed with AccessDeniedView when primary feature lacks view permission', async () => {
    permState.permissions = { collections: { view: false } };
    await renderWorkbench(
      <CrudWorkbenchPage
        config={{ featureName: 'collections', title: 'Collections', subName: 'Sales' }}
      >
        <div>Canvas</div>
      </CrudWorkbenchPage>
    );
    expect(container.querySelector('[data-testid="mock-access-denied"]')?.textContent).toContain(
      'Collections'
    );
    expect(container.textContent).not.toContain('Canvas');
  });

  it('exposes multi-feature RBAC, companyScope, KPI stats, toolbar, canvas, and extraModals via useWorkbenchScope', async () => {
    permState.permissions = {
      collections: { view: true, allocate: true, certificate: true },
      'write-offs': { view: true, create: true },
    };

    const utilsApi = vi.fn().mockResolvedValue({
      companies: [
        { id: 'c-1', company_name: 'Acme Ltd' },
        { id: 'c-2', company_name: 'Beta Corp' },
      ],
    });

    let capturedScope = null;
    function CanvasProbe() {
      const ctx = useWorkbenchScope();
      capturedScope = ctx;
      return (
        <div data-testid="canvas-probe">
          company={ctx.companyId};alloc={String(ctx.can.allocate)};wo={String(ctx.canByFeature['write-offs']?.create)}
        </div>
      );
    }

    await renderWorkbench(
      <CrudWorkbenchPage
        config={{ featureName: 'collections', title: 'Collections', subName: 'Sales Management' }}
        features={{ 'write-offs': ['view', 'create'] }}
        companyScope={{
          utilsApi,
          urlKey: 'company',
          autoSelectFirst: true,
          syncUrl: true,
          clearParamsOnChange: ['customer'],
        }}
        filters={<div data-testid="custom-filter">Customer Picker</div>}
        toolbarActions={<button type="button" data-testid="toolbar-act">Auto-match</button>}
        stats={[
          { key: 'open', label: 'Open Items', value: '12,000.00', variant: 'primary' },
        ]}
        extraModals={({ companyId }) => (
          <div data-testid="extra-modal">modal-company={companyId}</div>
        )}
      >
        <CanvasProbe />
      </CrudWorkbenchPage>
    );

    expect(utilsApi).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[data-testid="mock-page-title"]')?.textContent).toContain(
      'Collections'
    );
    expect(container.querySelector('[data-testid="mock-filter-container"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="custom-filter"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="toolbar-act"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="canvas-probe"]')?.textContent).toBe(
      'company=c-1;alloc=true;wo=true'
    );
    expect(container.querySelector('[data-testid="extra-modal"]')?.textContent).toBe(
      'modal-company=c-1'
    );
    expect(container.textContent).toContain('Open Items');
    expect(capturedScope.uiPermissions.canView).toBe(true);

    // Switching company triggers URL patch & clears dependent params
    const select = container.querySelector('[data-testid="mock-company-dropdown"]');
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLSelectElement.prototype,
        'value'
      ).set;
      setter.call(select, 'c-2');
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(capturedScope.companyId).toBe('c-2');
    expect(navState.replace).toHaveBeenCalled();
  });

  it('renders emptyState when showEmptyState is true and skips canvas', async () => {
    permState.permissions = { collections: { view: true } };
    await renderWorkbench(
      <CrudWorkbenchPage
        config={{ featureName: 'collections', title: 'Collections' }}
        showEmptyState={true}
        emptyState={<div data-testid="empty-prompt">Select a customer</div>}
      >
        <div data-testid="live-canvas">Live Canvas</div>
      </CrudWorkbenchPage>
    );
    expect(container.querySelector('[data-testid="empty-prompt"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="live-canvas"]')).toBeNull();
  });

  it('returns safe defaults from useWorkbenchScope when rendered outside CrudWorkbenchPage', async () => {
    let fallback = null;
    function StandaloneProbe() {
      fallback = useWorkbenchScope();
      return <div>ok</div>;
    }
    await renderWorkbench(<StandaloneProbe />);
    expect(fallback.companyId).toBe('');
    expect(typeof fallback.setCompanyId).toBe('function');
    expect(typeof fallback.reload).toBe('function');
  });

  it('renders toolbarActions when filterContainer is false and no filters or company picker are shown', async () => {
    permState.permissions = { collections: { view: true } };
    await renderWorkbench(
      <CrudWorkbenchPage
        config={{ featureName: 'collections', title: 'Collections' }}
        filterContainer={false}
        toolbarActions={<button type="button" data-testid="solo-toolbar-action">Refresh</button>}
      >
        <div>Canvas</div>
      </CrudWorkbenchPage>
    );
    expect(container.querySelector('[data-testid="solo-toolbar-action"]')).toBeTruthy();
  });

  it('shows the company selector when a single company is present, required, and auto-selection is disabled', async () => {
    permState.permissions = { collections: { view: true } };
    const utilsApi = vi.fn().mockResolvedValue({
      companies: [{ id: 'c-1', company_name: 'Only Co' }],
    });
    await renderWorkbench(
      <CrudWorkbenchPage
        config={{ featureName: 'collections', title: 'Collections' }}
        companyScope={{
          utilsApi,
          required: true,
          autoSelectFirst: false,
          autoSelectSingle: false,
        }}
      >
        <div>Canvas</div>
      </CrudWorkbenchPage>
    );
    expect(container.querySelector('[data-testid="mock-company-dropdown"]')).toBeTruthy();
  });
});
