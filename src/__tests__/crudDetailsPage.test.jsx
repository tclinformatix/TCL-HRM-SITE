import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { CrudDetailsPage, resolveAction } from '@/core/components/details';
import { useCrudDetails } from '@/core/hooks/useCrudDetails';
import { useFeaturePermissions } from '@/context/PermissionsStore';

// Mock next/navigation
const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useParams: () => ({ id: '123' }),
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => '/salary/test-module/123',
  useSearchParams: () => new URLSearchParams(),
}));

// Mock PermissionsStore
vi.mock('@/context/PermissionsStore', () => ({
  useFeaturePermissions: vi.fn(() => ({
    loading: false,
    can: { view: true, update: true, delete: true, create: true, auditView: true },
  })),
}));

// Mock NavigationHistoryContext
vi.mock('@/context/NavigationHistoryContext', () => ({
  useNavigationHistory: () => ({
    getFallbackUrl: (url) => url || '/',
    goBack: vi.fn(),
  }),
  NavigationHistoryProvider: ({ children }) => children,
}));

// Mock ModuleActionModals to avoid React Bootstrap Modal portal rendering in renderToStaticMarkup
vi.mock('@/core/hooks/useRecordActions', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    ModuleActionModals: () => <div data-testid="mock-action-modals" />,
  };
});



// Mock useLayoutContext (RichActionDropdown reads theme from it)
vi.mock('@/context/useLayoutContext', () => ({
  useLayoutContext: () => ({ theme: 'light' }),
}));

// Mock toast
vi.mock('@/utils/toast', () => ({
  showToast: vi.fn(),
}));

const mockConfig = {
  featureName: 'test-module',
  modelName: 'Test Record',
  basePath: '/salary/test-module',
  queryKey: 'test-module',
  recordLabel: 'company_name',
  detailsActions: ['edit', 'delete', 'history'],
  detailsTitle: (record) => record?.company_name || 'Default Title',
  detailsSubtitle: (record) => `Status: ${record?.status || 'Active'}`,
};

const mockRecord = {
  id: '123',
  company_name: 'Acme Corp',
  status: 'ACTIVE',
  amount: 5000,
};

const mockApi = {
  getById: vi.fn().mockResolvedValue(mockRecord),
  update: vi.fn().mockResolvedValue({ success: true }),
  delete: vi.fn().mockResolvedValue({ success: true }),
  getHistory: vi.fn().mockResolvedValue([]),
};

const renderWithProviders = (ui, queryData = mockRecord) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  if (queryData) {
    const idKey = String(queryData?.id || '123');
    queryClient.setQueryData(['test-module', 'details', idKey], queryData);
  }

  return renderToStaticMarkup(
    <QueryClientProvider client={queryClient}>
      {ui}
    </QueryClientProvider>
  );
};

describe('useCrudDetails Hook (via Component Harness)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('resolves declarative title, subtitle, and action handlers', () => {
    let capturedHook = null;

    function Harness() {
      capturedHook = useCrudDetails({ config: mockConfig, api: mockApi, recordId: '123' });
      return <div>Title: {capturedHook.title}</div>;
    }

    const html = renderWithProviders(<Harness />);
    expect(html).toContain('Title: Acme Corp');
    expect(capturedHook).toBeDefined();
    expect(capturedHook.id).toBe('123');
    expect(capturedHook.title).toBe('Acme Corp');
    expect(capturedHook.subtitle).toBe('Status: ACTIVE');
    expect(typeof capturedHook.handlers.edit).toBe('function');
    expect(typeof capturedHook.handlers.delete).toBe('function');
    expect(typeof capturedHook.handlers.history).toBe('function');
  });

  it('triggers delete API and router navigation on delete action', async () => {
    let capturedHook = null;

    function Harness() {
      capturedHook = useCrudDetails({ config: mockConfig, api: mockApi, recordId: '123' });
      return null;
    }

    renderWithProviders(<Harness />);
    expect(capturedHook).toBeDefined();

    await capturedHook.handlers.delete();
    expect(mockApi.delete).toHaveBeenCalledWith('123');
    expect(mockPush).toHaveBeenCalledWith('/salary/test-module');
  });

  it('requests detailsPermissions (not listPermissions) from useFeaturePermissions', () => {
    const scopedConfig = {
      ...mockConfig,
      listPermissions: ['view', 'create', 'audit-view-model', 'delete', 'audit-view'],
      detailsPermissions: ['view', 'update', 'delete', 'audit-view'],
    };

    function Harness() {
      useCrudDetails({ config: scopedConfig, api: mockApi, recordId: '123' });
      return null;
    }

    renderWithProviders(<Harness />);

    expect(useFeaturePermissions).toHaveBeenCalledWith(
      expect.objectContaining({
        featureName: 'test-module',
        scopedPermissions: ['view', 'update', 'delete', 'audit-view'],
        actions: ['view', 'update', 'delete', 'audit-view'],
      }),
      ['view', 'update', 'delete', 'audit-view']
    );
  });
});

describe('CrudDetailsPage Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockSections = (record) => [
    {
      title: 'General Information',
      titleIcon: 'solar:info-circle-broken',
      fields: [
        { label: 'Company Name', value: record?.company_name },
        { label: 'Status', value: record?.status, type: 'badge' },
      ],
    },
  ];

  it('renders DetailsHeader with resolved title, subtitle, and sections', () => {
    const html = renderWithProviders(
      <CrudDetailsPage
        config={mockConfig}
        api={mockApi}
        recordId="123"
        sections={mockSections}
      />
    );

    // Header Title & Subtitle
    expect(html).toContain('Acme Corp');
    expect(html).toContain('Status: ACTIVE');

    // Section title & field label
    expect(html).toContain('General Information');
    expect(html).toContain('Company Name');
  });

  it('renders children slot for custom cards (e.g. ExemptedEmployeesCard)', () => {
    const html = renderWithProviders(
      <CrudDetailsPage
        config={mockConfig}
        api={mockApi}
        recordId="123"
        sections={mockSections}
      >
        {({ record }) => (
          <div className="custom-domain-slot">
            Custom Domain Card for {record?.company_name}
          </div>
        )}
      </CrudDetailsPage>
    );

    expect(html).toContain('Custom Domain Card for Acme Corp');
  });

  it('renders beforeSections and afterSections slots properly', () => {
    const html = renderWithProviders(
      <CrudDetailsPage
        config={mockConfig}
        api={mockApi}
        recordId="123"
        sections={mockSections}
        beforeSections={<div className="before-slot">Before Sections Content</div>}
        afterSections={<div className="after-slot">After Sections Content</div>}
      />
    );

    expect(html).toContain('Before Sections Content');
    expect(html).toContain('After Sections Content');
  });

  it('correctly consumes standalone detailConfig object defining actions, title, subtitle, and sections', () => {
    const standaloneDetailConfig = {
      actions: ['edit', 'delete'],
      title: (r) => `Entity: ${r?.company_name}`,
      subtitle: (r) => `Custom Subtitle: ${r?.status}`,
      sections: (r) => [
        {
          title: 'Config-Driven Section',
          fields: [{ label: 'Custom Field', value: r?.amount }],
        },
      ],
    };

    const html = renderWithProviders(
      <CrudDetailsPage
        config={mockConfig}
        detailConfig={standaloneDetailConfig}
        api={mockApi}
        recordId="123"
      />
    );

    expect(html).toContain('Entity: Acme Corp');
    expect(html).toContain('Custom Subtitle: ACTIVE');
    expect(html).toContain('Config-Driven Section');
    expect(html).toContain('Custom Field');
  });

  it('wires onSignatorySuccess into renderHeader and handlers.onSuccess for automatic refetching', () => {
    let capturedHeaderProps = null;
    const customSignatoryCallback = vi.fn();

    renderWithProviders(
      <CrudDetailsPage
        config={mockConfig}
        api={mockApi}
        recordId="123"
        onSignatorySuccess={customSignatoryCallback}
        renderHeader={(headerProps) => {
          capturedHeaderProps = headerProps;
          return <div className="test-header">{headerProps.title}</div>;
        }}
      />
    );

    expect(capturedHeaderProps).toBeDefined();
    expect(typeof capturedHeaderProps.onSignatorySuccess).toBe('function');
    expect(typeof capturedHeaderProps.handlers?.onSuccess).toBe('function');
    expect(typeof capturedHeaderProps.reload).toBe('function');
  });

  it('automatically hides sections whose fields are all hidden, while rendering populated ones', () => {
    const detailConfigWithEmptySection = {
      sections: () => [
        {
          title: 'Visible Section',
          fields: [{ label: 'Visible Field', value: 'Hello World', hidden: false }],
        },
        {
          title: 'Statement, Comments & Documents',
          fields: [
            { label: 'Reason Details', value: null, hidden: true },
            { label: 'Employee Comments', value: null, hidden: true },
            { label: 'Termination Letter', value: null, hidden: true },
          ],
        },
      ],
    };

    const html = renderWithProviders(
      <CrudDetailsPage
        config={mockConfig}
        detailConfig={detailConfigWithEmptySection}
        api={mockApi}
        recordId="123"
      />
    );

    expect(html).toContain('Visible Section');
    expect(html).toContain('Visible Field');
    // The section with all hidden fields must NOT be rendered in the DOM
    expect(html).not.toContain('Statement, Comments & Documents');
  });

  it('preserves section if hideIfEmpty is explicitly false', () => {
    const detailConfigWithExplicitShow = {
      sections: () => [
        {
          title: 'Empty But Forced Visible',
          hideIfEmpty: false,
          fields: [{ label: 'Hidden Field', value: null, hidden: true }],
        },
      ],
    };

    const html = renderWithProviders(
      <CrudDetailsPage
        config={mockConfig}
        detailConfig={detailConfigWithExplicitShow}
        api={mockApi}
        recordId="123"
      />
    );

    expect(html).toContain('Empty But Forced Visible');
  });

  it('automatically resolves nested dot-path keys from record and passes resolved value to render formatters', () => {
    const nestedRecord = {
      id: '2252',
      employee: {
        employee_id: 'TCL99999',
        employee_full_name: 'TCL Informatix Ltd Admin',
        employee_designation: 'test-1',
      },
      leave_policy: {
        leave_type: 'Casual Leave',
      },
      leave_days: 1,
      status: 'Pending',
    };

    const staticDetailConfig = {
      actions: ['edit', 'delete'],
      stats: [
        {
          label: 'Status',
          render: (r) => `[Badge:${r?.status}]`,
        },
      ],
      sections: [
        {
          title: 'Employee Details',
          fields: [
            { label: 'Employee ID', key: 'employee.employee_id' },
            { label: 'Name', key: 'employee.employee_full_name' },
            { label: 'Designation', key: 'employee.employee_designation' },
          ],
        },
        {
          title: 'Leave Details',
          fields: [
            { label: 'Leave Type', key: 'leave_policy.leave_type' },
            {
              label: 'Total Days',
              key: 'leave_days',
              render: (val) => `${val ?? 0} ${val === 1 ? 'Day' : 'Days'}`,
            },
          ],
        },
      ],
    };

    const html = renderWithProviders(
      <CrudDetailsPage
        config={mockConfig}
        detailConfig={staticDetailConfig}
        api={mockApi}
        recordId="2252"
      />,
      nestedRecord
    );

    expect(html).toContain('TCL99999');
    expect(html).toContain('TCL Informatix Ltd Admin');
    expect(html).toContain('test-1');
    expect(html).toContain('Casual Leave');
    expect(html).toContain('1 Day');
    expect(html).toContain('[Badge:Pending]');
  });

  it('renders data-guide anchors on header, stats strip, and section cards when configured', () => {
    const guidedDetailConfig = {
      guideId: 'leave-balance/detail',
      statsGuideAnchor: 'leave-balance/detail.summary',
      stats: [{ label: 'Total', value: () => '10 Days' }],
      sections: [
        {
          title: 'Overview',
          guideAnchor: 'leave-balance/detail.overview',
          fields: [{ label: 'Company', key: 'company_name' }],
        },
      ],
    };

    const html = renderWithProviders(
      <CrudDetailsPage
        config={mockConfig}
        detailConfig={guidedDetailConfig}
        api={mockApi}
        recordId="123"
      />
    );

    expect(html).toContain('data-guide="leave-balance/detail.header"');
    expect(html).toContain('data-guide="leave-balance/detail.summary"');
    expect(html).toContain('data-guide="leave-balance/detail.overview"');
  });

  it('safely handles (payload), (payload, form), (id, payload), and (payload, id) in EditModal onSubmit', async () => {
    let capturedOnSubmit = null;
    const MockEditModal = ({ onSubmit }) => {
      capturedOnSubmit = onSubmit;
      return null;
    };

    renderWithProviders(
      <CrudDetailsPage
        config={mockConfig}
        api={mockApi}
        recordId="123"
        EditModal={MockEditModal}
      />
    );

    expect(typeof capturedOnSubmit).toBe('function');

    // 1. Standard single-argument (payload)
    await capturedOnSubmit({ reason: 'A' });
    expect(mockApi.update).toHaveBeenLastCalledWith('123', { reason: 'A' });

    // 2. CrudFormModal 2-arg (payload, form)
    const mockForm = { setError: vi.fn() };
    await capturedOnSubmit({ reason: 'B' }, mockForm);
    expect(mockApi.update).toHaveBeenLastCalledWith('123', { reason: 'B' });

    // 3. Legacy 2-arg (id, payload)
    await capturedOnSubmit(456, { reason: 'C' });
    expect(mockApi.update).toHaveBeenLastCalledWith(456, { reason: 'C' });

    // 4. Reversed 2-arg (payload, id) — prevents sending payload object as URL ID
    await capturedOnSubmit({ reason: 'D' }, 789);
    expect(mockApi.update).toHaveBeenLastCalledWith(789, { reason: 'D' });
  });

  it('renders Edit and Delete actions for non-workflow records without a status field, while hiding Delete for non-DRAFT workflow records', () => {
    const statuslessRecord = { id: '43', company_name: 'Arden Long' };
    const html = renderWithProviders(
      <CrudDetailsPage
        config={mockConfig}
        api={mockApi}
        recordId="43"
        sections={mockSections}
      />,
      statuslessRecord
    );

    // RichActionDropdown renders the Actions button when Edit/Delete resolve
    expect(html).toContain('Actions');

    // Direct resolveAction checks: non-workflow record without status allows Edit and Delete
    const statuslessEdit = resolveAction('edit', {
      record: statuslessRecord,
      can: { update: true },
      handlers: { edit: vi.fn() },
    });
    expect(statuslessEdit).not.toBeNull();
    expect(statuslessEdit.label).toBe('Edit Record');

    const statuslessDelete = resolveAction('delete', {
      record: statuslessRecord,
      can: { delete: true },
      handlers: { delete: vi.fn() },
    });
    expect(statuslessDelete).not.toBeNull();
    expect(statuslessDelete.label).toBe('Delete Record');

    // Workflow record with APPROVED status (and no can_delete flag) hides Delete
    const approvedDelete = resolveAction('delete', {
      record: { id: '44', status: 'APPROVED' },
      can: { delete: true },
      handlers: { delete: vi.fn() },
    });
    expect(approvedDelete).toBeNull();
  });

  it('renders mobile-first responsive header slots, odd-count full-width last KPI tile, and non-cramped DetailsCard columns', () => {
    const responsiveDetailConfig = {
      actions: ['edit', 'delete', 'history'],
      stats: [
        { label: 'Notice Duration', value: () => '30 Days', variant: 'primary' },
        { label: 'Linked Resignations', value: () => 3, variant: 'info' },
        { label: 'Company', value: () => 'Tanvir Constructions Limited', variant: 'secondary' },
      ],
      sections: [
        {
          title: 'Policy Specifications',
          fields: [
            { label: 'Shift Name', key: 'company_name', col: 3 },
            { label: 'Notes', value: 'Full width description', col: 12 },
          ],
        },
      ],
    };

    const html = renderWithProviders(
      <CrudDetailsPage
        config={mockConfig}
        detailConfig={responsiveDetailConfig}
        api={mockApi}
        recordId="123"
      />
    );

    // Responsive DetailsHeader layout slots
    expect(html).toContain('details-header-inner');
    expect(html).toContain('details-header-back');
    expect(html).toContain('details-header-title');
    expect(html).toContain('details-header-actions');

    // KPI tiles use responsive kpi-tile classes; numeric values use mono, prose uses sans-serif
    expect(html).toContain('kpi-tile-label');
    expect(html).toContain('kpi-tile-value-mono');
    // 3rd odd tile spans col-12 on mobile instead of leaving a 50% orphan gap
    expect(html).toContain('col-md-4 col-sm-12 col-12');

    // Shorthand col: 3 maps to col-12 on xs (never col-3 on mobile) while preserving lg-3 / xl-3
    expect(html).toContain('col-xl-3 col-lg-3 col-md-6 col-sm-6 col-12');
    expect(html).not.toMatch(/class="[^"]*\bcol-3\b/);
  });
});



