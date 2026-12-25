// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

const mockBulkPerms = {
  permissions: {},
  loading: false,
};

vi.mock('next/navigation', () => ({
  usePathname: () => '/attendance/holiday',
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/hooks/usePermissions', () => ({
  useBulkPagePermissions: vi.fn(() => ({
    permissions: mockBulkPerms.permissions,
    loading: mockBulkPerms.loading,
    hasPermission: (feat, act) => Boolean(mockBulkPerms.permissions?.[feat]?.[act]),
    isSuperUser: false,
  })),
  usePermissions: vi.fn(() => ({
    checkMultiplePermissions: vi.fn(),
    checkBulkPermissions: vi.fn(),
    isSuperUser: () => false,
  })),
  usePagePermissions: vi.fn(() => ({
    permissions: {},
    loading: false,
    hasPermission: () => false,
    isSuperUser: false,
  })),
}));

vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: function MockIconifyIcon({ icon }) {
    return <span data-icon={icon} />;
  },
}));

import { usePermissionStore } from '@/context/PermissionsStore';
import { LayoutProvider, useLayoutContext } from '@/context/useLayoutContext';
import useViewPort from '@/hooks/useViewPort';
import CrudTabs from '@/core/components/tabs/CrudTabs';

describe('Architecture Fixes Verification', () => {
  beforeEach(() => {
    mockBulkPerms.permissions = {};
    mockBulkPerms.loading = false;
  });

  it('keeps PermissionsStore fail-closed when PermissionsProvider is not mounted', () => {
    let storeValue = null;
    function StoreProbe() {
      storeValue = usePermissionStore();
      return null;
    }

    renderToStaticMarkup(<StoreProbe />);

    expect(storeValue.isUnmountedFallback).toBe(true);
    expect(storeValue.can('company-holiday', 'view')).toBe(false);
    expect(storeValue.canAccess('company-holiday')).toBe(false);
    expect(storeValue.getModuleCan('company-holiday').view).toBe(false);
    expect(storeValue.getModuleCan('company-holiday').create).toBe(false);
  });

  it('renders LayoutProvider and useViewPort safely during SSR without { ssr: false }', () => {
    function LayoutConsumer() {
      const layout = useLayoutContext();
      const viewport = useViewPort();
      return (
        <div
          data-theme={layout.theme}
          data-menu-size={layout.activeMenuSize}
          data-width={viewport.width}
        />
      );
    }

    const html = renderToStaticMarkup(
      <LayoutProvider>
        <LayoutConsumer />
      </LayoutProvider>
    );

    expect(html).toContain('data-theme="light"');
    expect(html).toContain('data-menu-size="default"');
    expect(html).toContain('data-width="1200"');
  });

  it('enforces real scoped tab RBAC via useBulkPagePermissions in CrudTabs when PermissionsProvider is absent', () => {
    function AllowedTab() {
      return <div>Allowed Tab Content</div>;
    }
    function DeniedTab() {
      return <div>Denied Tab Content</div>;
    }

    mockBulkPerms.permissions = {
      'company-holiday': { view: true, create: false },
      'employee-specific-holiday': { view: false },
    };

    const tabs = [
      { key: 'company', label: 'Company Holiday', feature: 'company-holiday', permission: 'view', component: AllowedTab },
      { key: 'employee', label: 'Employee Holiday', feature: 'employee-specific-holiday', permission: 'view', component: DeniedTab },
    ];

    const html = renderToStaticMarkup(<CrudTabs tabs={tabs} defaultTab="company" />);
    expect(html).toContain('Company Holiday');
    expect(html).toContain('Allowed Tab Content');
    expect(html).not.toContain('Employee Holiday');
    expect(html).not.toContain('Denied Tab Content');
  });
});
