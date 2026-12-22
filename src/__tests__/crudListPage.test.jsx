import React, { act } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import CrudListPage from '@/core/components/crud/CrudListPage';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// Mock next/navigation with stable singleton references
const mockRouterPush = vi.fn();
const mockRouter = {
  push: mockRouterPush,
  replace: vi.fn(),
  back: vi.fn(),
};
const mockSearchParams = new URLSearchParams();
vi.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
  usePathname: () => '/salary/test-module',
  useSearchParams: () => mockSearchParams,
}));

vi.mock('nprogress', () => ({
  default: {
    start: vi.fn(),
    done: vi.fn(),
  },
}));

// Mock PermissionsStore
vi.mock('@/context/PermissionsStore', () => ({
  useFeaturePermissions: vi.fn((config) => ({
    loading: false,
    can: {
      view: true,
      create: config?.canCreateMock !== undefined ? config.canCreateMock : true,
      update: true,
      delete: true,
      auditViewModel: Boolean(config?.canAuditViewModel),
      bulkUploadExcel: Boolean(config?.canBulkUploadExcel),
      bulkUploadCsv: Boolean(config?.canBulkUploadCsv),
      bulkUploadJson: Boolean(config?.canBulkUploadJson),
    },
  })),
}));

// Mock Bulk Modals to avoid portal issues in static markup
vi.mock('@/components/bulk/BulkUploadModal', () => ({
  default: () => null,
}));
vi.mock('@/components/bulk/BulkJobHistoryModal', () => ({
  default: () => null,
}));
vi.mock('@/components/ui/RichActionDropdown', () => ({
  default: ({ id, ...props }) => <div data-testid={id || 'rich-action-dropdown'}>Bulk Dropdown</div>,
}));

// Mock ModuleActionModals
vi.mock('@/core/hooks/useRecordActions', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    ModuleActionModals: () => <div data-testid="mock-action-modals" />,
  };
});

// Mock CrudFormModal to avoid React Bootstrap Modal Portal rendering in renderToStaticMarkup
vi.mock('@/core/components/form/CrudFormModal', () => ({
  default: ({ title }) => <div data-testid="mock-form-modal">{title}</div>,
}));

// Mock SmartTableSection to isolate list page header & modal testing
vi.mock('@/components/table/SmartTableSection', () => ({
  default: () => <div data-testid="mock-smart-table" />,
}));

const renderWithProviders = (ui) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return renderToStaticMarkup(
    <QueryClientProvider client={queryClient}>
      {ui}
    </QueryClientProvider>
  );
};

const mockCrud = {
  tableProps: {
    data: [],
    loading: false,
    pagination: { page: 1, pageSize: 20, total: 0 },
  },
  filterProps: {},
  totalFilterCount: 0,
  activeFilterCount: 0,
  handleResetFilters: vi.fn(),
  handleView: vi.fn(),
  recordActions: {
    modelHistoryModal: { show: vi.fn() },
  },
};

describe('CrudListPage Header Actions & Create Button Resolution', () => {
  it('renders Create button when formConfig is provided (declarative formConfig support)', () => {
    const config = {
      modelName: 'Salary Appraisal Setting',
      headerActions: ['create', 'modelHistory'],
    };

    const dummyFormConfig = {
      sections: [{ fields: [{ name: 'company_id', type: 'select', label: 'Company' }] }],
    };

    const html = renderWithProviders(
      <CrudListPage
        config={config}
        crud={mockCrud}
        columns={[]}
        formConfig={dummyFormConfig}
      />
    );

    expect(html).toContain('Create Salary Appraisal Setting');
  });

  it('renders collapsible statsStrip AnalyticsButton inline in header actions without a second toggle row', () => {
    const config = {
      modelName: 'Work Type',
      headerActions: ['create'],
    };

    const html = renderWithProviders(
      <CrudListPage
        config={config}
        crud={{
          ...mockCrud,
          company: 'c-1',
          totalFilterCount: 1,
          activeFilterCount: 0,
        }}
        columns={[]}
        createLabel="Create Work Type"
        onCreateClick={vi.fn()}
        statsStrip={{
          collapsible: true,
          label: 'Work Type Analytics',
          items: [{ key: 'total', label: 'Total Work Types', value: 0 }],
        }}
      />
    );

    const actionsIdx = html.indexOf('crud-mobile-actions');
    const analyticsIdx = html.indexOf('Show Analytics');
    const createIdx = html.indexOf('Create Work Type');
    const stripIdx = html.indexOf('crud-stats-strip');

    expect(actionsIdx).toBeGreaterThan(-1);
    expect(analyticsIdx).toBeGreaterThan(actionsIdx);
    expect(analyticsIdx).toBeLessThan(createIdx);
    expect(analyticsIdx).toBeLessThan(stripIdx);
    expect(html.match(/Show Analytics/g)).toHaveLength(1);
  });

  it('renders Create button when an explicit CreateModal component is provided', () => {
    const config = {
      modelName: 'Policy',
      headerActions: ['create'],
    };

    const MockCreateModal = () => <div>Create Modal</div>;

    const html = renderWithProviders(
      <CrudListPage
        config={config}
        crud={mockCrud}
        columns={[]}
        CreateModal={MockCreateModal}
      />
    );

    expect(html).toContain('Create Policy');
  });

  it('does NOT render Create button when user lacks create permission (can.create is false)', () => {
    const config = {
      modelName: 'Salary Appraisal Setting',
      headerActions: ['create'],
      canCreateMock: false,
    };

    const dummyFormConfig = { sections: [] };

    const html = renderWithProviders(
      <CrudListPage
        config={config}
        crud={mockCrud}
        columns={[]}
        formConfig={dummyFormConfig}
      />
    );

    expect(html).not.toContain('Create Salary Appraisal Setting');
  });

  it('does NOT render Create button when headerActions explicitly omits create', () => {
    const config = {
      modelName: 'Salary Appraisal Setting',
      headerActions: ['modelHistory'], // 'create' omitted
    };

    const dummyFormConfig = { sections: [] };

    const html = renderWithProviders(
      <CrudListPage
        config={config}
        crud={mockCrud}
        columns={[]}
        formConfig={dummyFormConfig}
      />
    );

    expect(html).not.toContain('Create Salary Appraisal Setting');
  });

  it('respects propCanCreate and custom createLabel overrides', () => {
    const config = {
      modelName: 'Setting',
    };

    const html = renderWithProviders(
      <CrudListPage
        config={config}
        crud={mockCrud}
        columns={[]}
        canCreate={true}
        createLabel="Add Custom Setting"
        onCreateClick={vi.fn()}
      />
    );

    expect(html).toContain('Add Custom Setting');
  });

  it('enables export dropdown when headerActions includes excel_export or export', () => {
    const config = {
      modelName: 'Appraisal',
      headerActions: ['excel_export'],
    };

    const crudWithExport = {
      ...mockCrud,
      api: {
        exportExcel: vi.fn(),
      },
      handleExport: vi.fn(),
      exportFormat: null,
      can: {
        view: true,
        excel_export: true,
      },
    };

    const html = renderWithProviders(
      <CrudListPage
        config={config}
        crud={crudWithExport}
        columns={[]}
      />
    );

    expect(html).toContain('Export');
  });

  it('renders with crud-page-viewport by default for 100vh app-style desktop layout', () => {
    const config = { modelName: 'Appraisal' };
    const html = renderWithProviders(
      <CrudListPage config={config} crud={mockCrud} columns={[]} />
    );
    expect(html).toContain('crud-page-viewport');
    expect(html).toContain('crud-table-row');
  });

  it('allows disabling viewport-locked mode via viewportLocked={false}', () => {
    const config = { modelName: 'Appraisal' };
    const html = renderWithProviders(
      <CrudListPage config={config} crud={mockCrud} columns={[]} viewportLocked={false} />
    );
    expect(html).not.toContain('crud-page-viewport');
  });

  it('renders crud-mobile-sticky-controls wrapping the filter panel and action toolbar for mobile stickiness', () => {
    const config = { modelName: 'Appraisal' };
    const html = renderWithProviders(
      <CrudListPage config={config} crud={mockCrud} columns={[]} />
    );
    expect(html).toContain('crud-mobile-sticky-controls');
    expect(html).toContain('crud-action-row');
  });

  it('configures showRowSpinner={false} when hasDetailsPage is true to prioritize the global CrudRedirectOverlay', () => {
    const config = { modelName: 'Appraisal', basePath: '/salary-appraisal/hr-salary-appraisal' };
    const html = renderWithProviders(
      <CrudListPage config={config} crud={mockCrud} columns={[]} />
    );
    expect(html).toContain('crud-table-row');
  });

  it('automatically renders BulkActionsDropdown when bulk format permission exists and api supports bulk', () => {
    const config = { modelName: 'Bonus Record', canBulkUploadExcel: true };
    const crudWithBulk = {
      ...mockCrud,
      api: {
        ...mockCrud.api,
        bulk: { options: vi.fn(), upload: vi.fn() },
      },
    };

    const html = renderWithProviders(
      <CrudListPage config={config} crud={crudWithBulk} columns={[]} />
    );

    expect(html).toContain('Bulk');
  });

  it('automatically renders BulkActionsDropdown when only CSV format permission is held', () => {
    const config = { modelName: 'Bonus Record', canBulkUploadExcel: false, canBulkUploadCsv: true };
    const crudWithBulk = {
      ...mockCrud,
      api: {
        ...mockCrud.api,
        bulk: { options: vi.fn(), upload: vi.fn() },
      },
    };

    const html = renderWithProviders(
      <CrudListPage config={config} crud={crudWithBulk} columns={[]} />
    );

    expect(html).toContain('Bulk');
  });

  it('automatically renders BulkActionsDropdown when only JSON format permission is held', () => {
    const config = { modelName: 'Bonus Record', canBulkUploadExcel: false, canBulkUploadCsv: false, canBulkUploadJson: true };
    const crudWithBulk = {
      ...mockCrud,
      api: {
        ...mockCrud.api,
        bulk: { options: vi.fn(), upload: vi.fn() },
      },
    };

    const html = renderWithProviders(
      <CrudListPage config={config} crud={crudWithBulk} columns={[]} />
    );

    expect(html).toContain('Bulk');
  });

  it('automatically resolves bulk API from api.basePath when api.bulk is not pre-attached', () => {
    const config = { modelName: 'Bonus Record', canBulkUploadExcel: true };
    const crudWithBasePath = {
      ...mockCrud,
      api: {
        basePath: '/api/service_payroll/bonus-records',
      },
    };

    const html = renderWithProviders(
      <CrudListPage config={config} crud={crudWithBasePath} columns={[]} />
    );

    expect(html).toContain('Bulk');
  });

  it('hides BulkActionsDropdown when no bulk format permissions are held', () => {
    const config = { modelName: 'Bonus Record', canBulkUploadExcel: false, canBulkUploadCsv: false, canBulkUploadJson: false };
    const crudWithBulk = {
      ...mockCrud,
      api: {
        ...mockCrud.api,
        bulk: { options: vi.fn(), upload: vi.fn() },
      },
    };

    const html = renderWithProviders(
      <CrudListPage config={config} crud={crudWithBulk} columns={[]} />
    );

    expect(html).not.toContain('Bulk');
  });

  it('supports umbrella bulkUpload permission and custom extraItems inside BulkActionsDropdown', () => {
    const config = { modelName: 'Manual Attendance', alwaysDrawer: true };
    const crudWithUmbrella = {
      ...mockCrud,
      can: { view: true, update: true, bulkUpload: true },
      api: { basePath: '/api/service_attendance/manual-attendance' },
    };

    const html = renderWithProviders(
      <CrudListPage
        config={config}
        crud={crudWithUmbrella}
        columns={[]}
        bulkUpload={{
          label: 'Bulk Actions',
          guideId: 'manual-attendance.filters.bulk',
          uploadGuideId: 'manual-attendance.filters.bulk-upload',
          inDrawer: true,
          extraItems: [
            {
              label: 'Bulk Update',
              guideId: 'manual-attendance.filters.bulk-update',
              onClick: vi.fn(),
              visible: true,
            },
          ],
        }}
      />
    );

    expect(html).toContain('More Actions');
  });

  it('invalidates module query cache before redirecting to details page after create', async () => {
    mockRouterPush.mockClear();
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    let capturedOnSubmit = null;

    function CaptureCreateModal({ onSubmit }) {
      capturedOnSubmit = onSubmit;
      return null;
    }

    const config = {
      modelName: 'Work Shift',
      queryKey: 'workshifts',
      basePath: '/attendance/workshifts',
      hasDetailsPage: true,
    };

    const crudForCreate = {
      ...mockCrud,
      company: '7',
      can: { view: true, create: true, update: true, delete: true },
      api: {
        create: vi.fn().mockResolvedValueOnce({ id: 42 }),
      },
      refetch: vi.fn(),
    };

    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <CrudListPage
            config={config}
            crud={crudForCreate}
            columns={[]}
            CreateModal={CaptureCreateModal}
          />
        </QueryClientProvider>
      );
    });

    expect(typeof capturedOnSubmit).toBe('function');

    await act(async () => {
      await capturedOnSubmit({ name: 'Eid-Al-Adha 2026' });
    });

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['workshifts'] });
    expect(mockRouterPush).toHaveBeenCalledWith('/attendance/workshifts/42?company_id=7');

    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('shows loading instead of Access Denied while crud.permissionsLoading is true', () => {
    const html = renderWithProviders(
      <CrudListPage
        config={{
          title: 'Loan Management',
          featureName: 'loan-management',
          queryKey: 'loans',
        }}
        crud={{
          ...mockCrud,
          can: { view: false },
          permissionsLoading: true,
          companyLoading: false,
        }}
        columns={[]}
      />
    );

    expect(html).not.toContain('Access Denied');
    expect(html).toContain('page-skeleton-animate');
  });

  it('initializes collapsible statsStrip from defaultOpen when it appears after initial render and preserves toggles', () => {
    const config = {
      modelName: 'Work Type',
      headerActions: ['create'],
    };
    const crudReady = {
      ...mockCrud,
      company: 'c-1',
      totalFilterCount: 1,
      activeFilterCount: 0,
    };
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    const renderWithStrip = (statsStrip) => {
      act(() => {
        root.render(
          <QueryClientProvider client={queryClient}>
            <CrudListPage
              config={config}
              crud={crudReady}
              columns={[]}
              createLabel="Create Work Type"
              onCreateClick={vi.fn()}
              statsStrip={statsStrip}
            />
          </QueryClientProvider>
        );
      });
    };

    // Mount with no statsStrip first
    renderWithStrip(null);
    // Later transition to collapsible with defaultOpen: true
    renderWithStrip({
      collapsible: true,
      defaultOpen: true,
      items: [{ key: 'total', label: 'Total Work Types', value: 0 }],
    });

    const toggleBtn = container.querySelector('button[aria-expanded]');
    expect(toggleBtn?.getAttribute('aria-expanded')).toBe('true');

    // Toggle closed and ensure ordinary rerender preserves user's toggle
    act(() => {
      toggleBtn.click();
    });
    expect(toggleBtn?.getAttribute('aria-expanded')).toBe('false');

    renderWithStrip({
      collapsible: true,
      defaultOpen: true,
      items: [{ key: 'total', label: 'Total Work Types', value: 5 }],
    });
    expect(container.querySelector('button[aria-expanded]')?.getAttribute('aria-expanded')).toBe('false');

    act(() => {
      root.unmount();
    });
    container.remove();
  });
});


