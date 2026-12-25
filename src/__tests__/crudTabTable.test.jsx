import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import {
  defineTabConfig,
  CrudTabTable,
  useCrudTab,
} from '@/core';
import { FEATURE_KEYS } from '@/config/featuresRegistry';

// Mock next/navigation
const mockSearchParams = new Map();
const mockPatchUrl = vi.fn();

vi.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: (key) => mockSearchParams.get(key) || null,
    toString: () => '',
  }),
  usePathname: () => '/mess-fooding/mess-fooding-management/42',
  useRouter: () => ({
    replace: vi.fn(),
    push: vi.fn(),
  }),
}));

vi.mock('@/core/hooks/useUrlFilter', () => ({
  default: () => mockPatchUrl,
  useUrlFilter: () => mockPatchUrl,
}));

vi.mock('@/components/modals/ActionConfirmModal', () => ({
  default: () => null,
}));
vi.mock('@/components/modals/RecordHistoryModal', () => ({
  default: () => null,
}));
vi.mock('@/components/modals/HistoryViewModal', () => ({
  default: () => null,
}));
vi.mock('@/components/ui/BulkUploadModal', () => ({
  default: () => null,
}));
vi.mock('@/components/ui/RichActionDropdown', () => ({
  default: ({ id, ...props }) => <div data-testid={id || 'rich-action-dropdown'}>Bulk Dropdown</div>,
}));
vi.mock('@/components/bulk/BulkUploadModal', () => ({
  default: () => null,
}));
vi.mock('@/components/bulk/BulkJobHistoryModal', () => ({
  default: () => null,
}));

// Mock Permission Store
const mockPermissions = {
  view: true,
  create: true,
  update: true,
  delete: true,
  'audit-view': true,
  bulk_upload: true,
  'bulk-upload': true,
  bulkUploadExcel: true,
  bulkUploadCsv: true,
  bulkUploadJson: true,
  export: true,
};

vi.mock('@/context/PermissionsStore', () => ({
  usePermissionStore: () => ({
    getModuleCan: (key) => mockPermissions,
    can: (key, act) => mockPermissions[act] ?? false,
    canAccess: () => true,
  }),
  useFeaturePermissions: () => ({
    can: mockPermissions,
    loading: false,
  }),
}));

const sampleTabConfig = defineTabConfig({
  key: 'collection-records',
  featureName: FEATURE_KEYS.MESS_FOODING_COLLECTION,
  modelName: 'Collection Record',
  parentKey: 'mess_fooding_header_id',
  headerActions: ['create', 'bulk_upload', 'export'],
  listActions: ['edit', 'delete', 'history'],
  requiresParentEdit: true,
  emptyText: 'No collection records found.',
});

const sampleColumns = [
  { key: 'employee_name', label: 'Employee' },
  { key: 'amount', label: 'Amount' },
];

const sampleRows = [
  { id: 101, employee_name: 'John Doe', amount: '120.00', can_edit: true, can_delete: true },
  { id: 102, employee_name: 'Jane Smith', amount: '150.00', can_edit: false, can_delete: false },
];

const mockApi = {
  get: vi.fn().mockResolvedValue({
    results: sampleRows,
    count: 2,
    total_pages: 1,
  }),
  create: vi.fn().mockResolvedValue({ id: 103 }),
  update: vi.fn().mockResolvedValue({ id: 101 }),
  delete: vi.fn().mockResolvedValue({ success: true }),
  getHistory: vi.fn().mockResolvedValue([]),
};

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

describe('Tab Sub-Module Architecture Suite', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockSearchParams.clear();
  });

  describe('defineTabConfig Contract', () => {
    it('correctly constructs standard tab configuration from featureKey', () => {
      const config = defineTabConfig(FEATURE_KEYS.MESS_FOODING_COLLECTION, {
        parentKey: 'mess_fooding_header_id',
        recordLabel: 'employee_name',
      });

      expect(config.key).toBe('mess-fooding-collection');
      expect(config.featureName).toBe(FEATURE_KEYS.MESS_FOODING_COLLECTION);
      expect(config.parentKey).toBe('mess_fooding_header_id');
      expect(config.recordLabel).toBe('employee_name');
      expect(config.headerActions).toContain('create');
      expect(config.listActions).toContain('edit');
      expect(config.listActions).toContain('delete');
      expect(config.listActions).toContain('history');
      expect(config.requiresParentEdit).toBe(true);
    });

    it('supports custom key, headerActions, and listActions overrides', () => {
      const config = defineTabConfig({
        key: 'custom-sub-tab',
        featureName: FEATURE_KEYS.MESS_FOODING_DISBURSEMENT,
        modelName: 'Disbursement Item',
        parentKey: 'header_pk',
        headerActions: ['create'],
        listActions: ['edit'],
        requiresParentEdit: false,
      });

      expect(config.key).toBe('custom-sub-tab');
      expect(config.modelName).toBe('Disbursement Item');
      expect(config.parentKey).toBe('header_pk');
      expect(config.requiresParentEdit).toBe(false);
      expect(config.headerActions).toEqual(['create']);
      expect(config.listActions).toEqual(['edit']);
    });

    it('throws when key cannot be resolved', () => {
      expect(() => defineTabConfig({})).toThrow('[defineTabConfig] Tab key or valid featureKey is required.');
    });
  });

  describe('CrudTabTable Rendering & Declarative Actions', () => {
    it('renders the sub-table with title, search input, and headers', () => {
      const queryClient = createTestQueryClient();

      const html = renderToStaticMarkup(
        <QueryClientProvider client={queryClient}>
          <CrudTabTable
            config={sampleTabConfig}
            api={mockApi}
            parentRecord={{ id: 42, can_edit: true }}
            columns={sampleColumns}
            queryOptions={{
              initialData: { results: sampleRows, count: 2 },
            }}
          />
        </QueryClientProvider>
      );

      // Title & container
      expect(html).toContain('Collection Record');
      // Column labels
      expect(html).toContain('Employee');
      expect(html).toContain('Amount');
      // Rendered data rows
      expect(html).toContain('John Doe');
      expect(html).toContain('Jane Smith');
      // Serial column
      expect(html).toContain('#');
    });

    it('renders declarative header actions (Add, BulkActionsDropdown) when permitted', () => {
      const queryClient = createTestQueryClient();

      const html = renderToStaticMarkup(
        <QueryClientProvider client={queryClient}>
          <CrudTabTable
            config={sampleTabConfig}
            api={mockApi}
            parentRecord={{ id: 42, can_edit: true }}
            columns={sampleColumns}
            bulkUpload={{ templateApi: vi.fn(), uploadApi: vi.fn() }}
            queryOptions={{
              initialData: { results: sampleRows, count: 2 },
            }}
          />
        </QueryClientProvider>
      );

      expect(html).toContain('Add');
      expect(html).toContain('Collection Record');
      expect(html).toContain('Bulk');
    });

    it('automatically renders BulkActionsDropdown when format permissions exist even if headerActions omits bulk_upload', () => {
      const queryClient = createTestQueryClient();
      const tabConfigWithoutBulk = defineTabConfig(FEATURE_KEYS.MESS_FOODING_COLLECTION, {
        key: 'collection-records',
        headerActions: ['create'], // omits bulk_upload
      });

      const html = renderToStaticMarkup(
        <QueryClientProvider client={queryClient}>
          <CrudTabTable
            config={tabConfigWithoutBulk}
            api={mockApi}
            parentRecord={{ id: 42, can_edit: true }}
            columns={sampleColumns}
            bulkUpload={{ templateApi: vi.fn(), uploadApi: vi.fn() }}
          />
        </QueryClientProvider>
      );

      // Must be automatically rendered due to format permissions!
      expect(html).toContain('Bulk');
    });

    it('automatically resolves bulk API from api.bulk when bulkUpload prop is omitted', () => {
      const queryClient = createTestQueryClient();
      const tabConfigWithoutBulk = defineTabConfig(FEATURE_KEYS.MESS_FOODING_COLLECTION, {
        key: 'collection-records',
        headerActions: ['create'],
      });
      const apiWithBulk = {
        ...mockApi,
        bulk: { options: vi.fn(), upload: vi.fn() },
      };

      const html = renderToStaticMarkup(
        <QueryClientProvider client={queryClient}>
          <CrudTabTable
            config={tabConfigWithoutBulk}
            api={apiWithBulk}
            parentRecord={{ id: 42, can_edit: true }}
            columns={sampleColumns}
          />
        </QueryClientProvider>
      );

      expect(html).toContain('Bulk');
    });

    it('automatically resolves bulk API from api.basePath when api.bulk and bulkUpload are omitted', () => {
      const queryClient = createTestQueryClient();
      const tabConfigWithoutBulk = defineTabConfig(FEATURE_KEYS.MESS_FOODING_COLLECTION, {
        key: 'collection-records',
        headerActions: ['create'],
      });
      const apiWithBasePath = {
        ...mockApi,
        basePath: '/api/mess-fooding/mess-fooding-debited',
      };

      const html = renderToStaticMarkup(
        <QueryClientProvider client={queryClient}>
          <CrudTabTable
            config={tabConfigWithoutBulk}
            api={apiWithBasePath}
            parentRecord={{ id: 42, can_edit: true }}
            columns={sampleColumns}
          />
        </QueryClientProvider>
      );

      expect(html).toContain('Bulk');
    });

    it('renders Bulk dropdown when only CSV or JSON format permission is provided via options.can', () => {
      const queryClient = createTestQueryClient();
      const tabConfigWithoutBulk = defineTabConfig(FEATURE_KEYS.MESS_FOODING_COLLECTION, {
        key: 'collection-records',
        headerActions: ['create'],
      });

      const htmlCsvOnly = renderToStaticMarkup(
        <QueryClientProvider client={queryClient}>
          <CrudTabTable
            config={tabConfigWithoutBulk}
            api={{ ...mockApi, bulk: { options: vi.fn(), upload: vi.fn() } }}
            parentRecord={{ id: 42, can_edit: true }}
            columns={sampleColumns}
            can={{ view: true, create: true, bulkUploadExcel: false, bulkUploadCsv: true, bulkUploadJson: false }}
          />
        </QueryClientProvider>
      );
      expect(htmlCsvOnly).toContain('Bulk');

      const htmlJsonOnly = renderToStaticMarkup(
        <QueryClientProvider client={queryClient}>
          <CrudTabTable
            config={tabConfigWithoutBulk}
            api={{ ...mockApi, bulk: { options: vi.fn(), upload: vi.fn() } }}
            parentRecord={{ id: 42, can_edit: true }}
            columns={sampleColumns}
            can={{ view: true, create: true, bulkUploadExcel: false, bulkUploadCsv: false, bulkUploadJson: true }}
          />
        </QueryClientProvider>
      );
      expect(htmlJsonOnly).toContain('Bulk');
    });

    it('does NOT render Bulk dropdown when all format permissions are false', () => {
      const queryClient = createTestQueryClient();
      const tabConfigWithoutBulk = defineTabConfig(FEATURE_KEYS.MESS_FOODING_COLLECTION, {
        key: 'collection-records',
        headerActions: ['create'],
      });

      const html = renderToStaticMarkup(
        <QueryClientProvider client={queryClient}>
          <CrudTabTable
            config={tabConfigWithoutBulk}
            api={{ ...mockApi, bulk: { options: vi.fn(), upload: vi.fn() } }}
            parentRecord={{ id: 42, can_edit: true }}
            columns={sampleColumns}
            can={{ view: true, create: true, bulkUploadExcel: false, bulkUploadCsv: false, bulkUploadJson: false }}
          />
        </QueryClientProvider>
      );
      expect(html).not.toContain('Bulk');
    });

    it('hides mutation actions when parentRecord is finalized (can_edit === false)', () => {
      const queryClient = createTestQueryClient();

      const html = renderToStaticMarkup(
        <QueryClientProvider client={queryClient}>
          <CrudTabTable
            config={sampleTabConfig}
            api={mockApi}
            parentRecord={{ id: 42, can_edit: false }}
            columns={sampleColumns}
            bulkUpload={{ templateApi: vi.fn(), uploadApi: vi.fn() }}
          />
        </QueryClientProvider>
      );

      // Add and Bulk Upload buttons must NOT be rendered because parentRecord.can_edit is false
      expect(html).not.toContain('Add Collection Record');
      expect(html).not.toContain('Bulk Upload');
    });
  });
});
