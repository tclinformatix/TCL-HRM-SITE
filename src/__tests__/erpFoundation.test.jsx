import React, { act } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  normalizeCompanies,
  normalizePaginatedResponse,
  useCrudList,
  useCrudTab,
  useCrudDetails,
  useCompanySolver,
  createCrudApi,
  createReportApi,
  PERMISSIONS,
  DETAILS_ACTIONS,
  CANONICAL_ACTIONS,
  resolveAction,
  partitionActions,
  http,
  erpHttp,
} from '@/core';
import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { signatoryApprovalApi } from '@/utils/erpSignatoryApi';
import { testCrudApi, testReportHubConfig } from '@/__tests__/testKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let mockRouteParams = { id: 'default-1' };
const mockSearchParams = new URLSearchParams();
const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockRouter = {
  push: mockPush,
  replace: mockReplace,
  back: vi.fn(),
};

vi.mock('next/navigation', () => ({
  useParams: () => mockRouteParams,
  useRouter: () => mockRouter,
  usePathname: () => '/erp/test-module',
  useSearchParams: () => mockSearchParams,
}));

vi.mock('@/context/PermissionsStore', () => ({
  usePermissionStore: () => ({
    getModuleCan: () => ({ view: true, create: true, update: true, delete: true }),
  }),
  useFeaturePermissions: () => ({
    loading: false,
    can: {
      view: true,
      create: true,
      update: true,
      delete: true,
      submit: true,
      post: true,
      release: true,
      resubmit: true,
      reopen: true,
      revise: true,
      archive: true,
    },
  }),
}));

describe('normalizeCompanies (ERP & HRM company payloads)', () => {
  it('returns empty array for null, undefined, or empty objects', () => {
    expect(normalizeCompanies(null)).toEqual([]);
    expect(normalizeCompanies(undefined)).toEqual([]);
    expect(normalizeCompanies({})).toEqual([]);
  });

  it('unwraps standard MetadataBuilder { companies: [...] } payload without mutating objects', () => {
    const raw = {
      companies: [
        { id: 'u1', company_name: 'Nexora Holdings' },
        { id: 'u2', company_name: 'Nexora Textiles' },
      ],
    };
    expect(normalizeCompanies(raw)).toEqual(raw.companies);
  });

  it('defensively flattens legacy 2D [[...]] company arrays', () => {
    const inner = [{ id: 'u1', company_name: 'Legacy ERP Co' }];
    expect(normalizeCompanies({ companies: [inner] })).toEqual(inner);
    expect(normalizeCompanies([inner])).toEqual(inner);
  });

  it('unwraps System B /lookups/companies/ { results: [{ id, label }] } and { data: { companies } }', () => {
    expect(
      normalizeCompanies({
        results: [{ id: 'u1', label: 'Payment Co' }],
      })
    ).toEqual([{ id: 'u1', label: 'Payment Co' }]);

    expect(
      normalizeCompanies({
        data: { companies: [{ id: 'u2', name: 'Intercompany Co' }] },
      })
    ).toEqual([{ id: 'u2', name: 'Intercompany Co' }]);
  });
});

describe('normalizePaginatedResponse (DRF flat + ERP nested pagination)', () => {
  it('normalizes flat DRF / system_manager Pagination envelope', () => {
    const res = normalizePaginatedResponse(
      {
        count: 45,
        total_pages: 3,
        current_page: 2,
        page_size: 20,
        next: 'http://erp.test/api/x/?page=3',
        previous: 'http://erp.test/api/x/?page=1',
        results: [{ id: 1 }, { id: 2 }],
      },
      { page: 1, pageSize: 20 }
    );

    expect(res).toEqual({
      results: [{ id: 1 }, { id: 2 }],
      count: 45,
      totalPages: 3,
      currentPage: 2,
      pageSize: 20,
      next: 'http://erp.test/api/x/?page=3',
      previous: 'http://erp.test/api/x/?page=1',
    });
  });

  it('normalizes nested requisition_management / sales / bulk pagination envelope', () => {
    const res = normalizePaginatedResponse(
      {
        pagination: {
          current_page: 2,
          total_pages: 5,
          page_size: 10,
          total_count: 48,
          has_next: true,
          has_previous: true,
          next_page: 3,
          previous_page: 1,
        },
        results: [{ id: 'r1' }],
      },
      { page: 1, pageSize: 20 }
    );

    expect(res).toEqual({
      results: [{ id: 'r1' }],
      count: 48,
      totalPages: 5,
      currentPage: 2,
      pageSize: 10,
      next: 3,
      previous: 1,
    });
  });

  it('handles plain arrays and nullish payloads gracefully', () => {
    expect(normalizePaginatedResponse([{ id: 1 }, { id: 2 }], { page: 1, pageSize: 20 })).toEqual({
      results: [{ id: 1 }, { id: 2 }],
      count: 2,
      totalPages: 1,
      currentPage: 1,
      pageSize: 20,
      next: null,
      previous: null,
    });

    expect(normalizePaginatedResponse(null, { page: 1, pageSize: 20 })).toEqual({
      results: [],
      count: 0,
      totalPages: 1,
      currentPage: 1,
      pageSize: 20,
      next: null,
      previous: null,
    });
  });
});

describe('ERP Hooks: useCompanySolver, useCrudList, useCrudDetails', () => {
  let container;
  let root;

  beforeEach(() => {
    vi.clearAllMocks();
    mockRouteParams = { id: 'default-1' };
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    if (root) {
      act(() => root.unmount());
      root = null;
    }
    if (container) {
      container.remove();
      container = null;
    }
  });

  it('useCompanySolver unwraps System B { results: [{ id, label }] } and 2D companies from utilsApi', async () => {
    let captured = null;
    const utilsApi = vi.fn().mockResolvedValueOnce({
      results: [{ id: 'erp-co-1', label: 'ERP Solo Co' }],
    });

    function Harness() {
      captured = useCompanySolver({ utilsApi });
      return <span>{captured.companyId}</span>;
    }

    await act(async () => {
      root.render(<Harness />);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(captured.companies).toEqual([{ id: 'erp-co-1', label: 'ERP Solo Co' }]);
    expect(captured.companyId).toBe('erp-co-1');
  });

  it('useCrudList reads nested pagination.total_count, uses companyParamKey, and resolves custom rowKey in getRowUrl', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const api = {
      getUtils: vi.fn().mockResolvedValue({
        companies: [{ id: 'co-uuid-9', company_name: 'Project Co' }],
      }),
      get: vi.fn().mockResolvedValue({
        pagination: {
          current_page: 1,
          total_pages: 4,
          page_size: 10,
          total_count: 37,
          next_page: 2,
          previous_page: null,
        },
        results: [{ project_code: 'PRJ-001', project_name: 'Tower One' }],
      }),
    };

    const config = {
      featureName: 'project',
      queryKey: 'project',
      basePath: '/project-management/project',
      companyParamKey: 'company',
      rowKey: 'project_code',
      filterKeys: [],
    };

    let captured = null;
    function Harness() {
      captured = useCrudList(config, api);
      return <div>{captured.records.length}</div>;
    }

    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <Harness />
        </QueryClientProvider>
      );
    });

    // Wait for company bootstrap -> TanStack Query list fetch -> re-render
    for (let i = 0; i < 10 && captured?.pagination?.totalRecords === 0; i += 1) {
      await act(async () => {
        await new Promise((r) => setTimeout(r, 15));
      });
    }

    expect(api.get).toHaveBeenCalledWith(
      expect.objectContaining({
        company: 'co-uuid-9',
        page: 1,
      })
    );
    expect(captured.pagination.totalRecords).toBe(37);
    expect(captured.pagination.totalPage).toBe(4);
    expect(captured.pagination.nextPage).toBe(2);
    expect(captured.getRowUrl({ project_code: 'PRJ-001' })).toBe(
      '/project-management/project/PRJ-001?company=co-uuid-9'
    );
  });

  it('useCrudDetails resolves explicit config.idParam (e.g. [paymentId]) and auto-wires ERP workflow verbs', async () => {
    mockRouteParams = { paymentId: 'pay-uuid-42' };
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const api = {
      getById: vi.fn().mockResolvedValue({ id: 'pay-uuid-42', status: 'APPROVED' }),
      post: vi.fn().mockResolvedValue({ detail: 'Posted to GL.' }),
      release: vi.fn().mockResolvedValue({ detail: 'Released.' }),
      resubmit: vi.fn().mockResolvedValue({ detail: 'Resubmitted.' }),
      reopen: vi.fn().mockResolvedValue({ detail: 'Reopened.' }),
      revise: vi.fn().mockResolvedValue({ detail: 'Revised.' }),
      archive: vi.fn().mockResolvedValue({ detail: 'Archived.' }),
    };

    const config = {
      featureName: 'payment-management',
      queryKey: 'payment-management',
      modelName: 'Payment',
      basePath: '/accounting/payment-management',
      idParam: 'paymentId',
    };

    let captured = null;
    function Harness() {
      captured = useCrudDetails({ config, api });
      return <div>{captured.id}</div>;
    }

    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <Harness />
        </QueryClientProvider>
      );
      await new Promise((r) => setTimeout(r, 20));
    });

    expect(captured.id).toBe('pay-uuid-42');
    expect(api.getById).toHaveBeenCalledWith('pay-uuid-42');

    for (const verb of ['post', 'release', 'resubmit', 'reopen', 'revise', 'archive']) {
      expect(typeof captured.handlers[verb]).toBe('function');
      await act(async () => {
        await captured.handlers[verb]();
      });
      expect(api[verb]).toHaveBeenCalledWith('pay-uuid-42');
    }
  });
});

describe('ERP Canonical Workflow Actions & Signatory Routing', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('registers canonical ERP workflow tokens in PERMISSIONS, DETAILS_ACTIONS, and CANONICAL_ACTIONS', () => {
    const verbs = [
      ['POST', 'post'],
      ['RELEASE', 'release'],
      ['RESUBMIT', 'resubmit'],
      ['REOPEN', 'reopen'],
      ['REVISE', 'revise'],
      ['ARCHIVE', 'archive'],
    ];

    verbs.forEach(([constKey, value]) => {
      expect(PERMISSIONS[constKey]).toBe(value);
      expect(DETAILS_ACTIONS[constKey]).toBe(value);
      expect(CANONICAL_ACTIONS[value]).toBeDefined();
      expect(CANONICAL_ACTIONS[value].recordKey).toBe(`can_${value}`);
    });
  });

  it('resolveAction and partitionActions enforce backend can_* flags and placement for ERP verbs', () => {
    const { primaryActions, dropdownActions } = partitionActions(
      [
        DETAILS_ACTIONS.POST,
        DETAILS_ACTIONS.RELEASE,
        DETAILS_ACTIONS.RESUBMIT,
        DETAILS_ACTIONS.REOPEN,
        DETAILS_ACTIONS.REVISE,
        DETAILS_ACTIONS.ARCHIVE,
      ],
      {
        record: {
          status: 'APPROVED',
          can_post: true,
          can_release: true,
          can_resubmit: false,
          can_reopen: true,
          can_revise: false,
          can_archive: true,
        },
        can: {
          post: true,
          release: true,
          resubmit: true,
          reopen: true,
          revise: true,
          archive: true,
        },
        handlers: {
          post: vi.fn(),
          release: vi.fn(),
          resubmit: vi.fn(),
          reopen: vi.fn(),
          revise: vi.fn(),
          archive: vi.fn(),
        },
      }
    );

    expect(primaryActions.map((a) => a.key)).toEqual(['post', 'release']);
    expect(dropdownActions.map((a) => a.key)).toEqual(['reopen', 'archive']);
    expect(resolveAction(DETAILS_ACTIONS.RESUBMIT, {
      record: { status: 'REJECTED', can_resubmit: true },
      can: { resubmit: true },
      handlers: { resubmit: vi.fn() },
    })).toMatchObject({ key: 'resubmit', placement: 'primary' });
  });

  it('signatoryApprovalApi routes ERP requests via erpHttp and HRM requests via http', async () => {
    const erpPost = vi.spyOn(erpHttp, 'post').mockResolvedValue({ ok: true });
    const hrmPost = vi.spyOn(http, 'post').mockResolvedValue({ ok: true });
    const erpGet = vi.spyOn(erpHttp, 'get').mockResolvedValue({ results: [] });

    await signatoryApprovalApi.approve(11, 'Looks good', false);
    expect(erpPost).toHaveBeenCalledWith(
      '/api/system-manager/signatory-layer-approval/11/approve/',
      { comments: 'Looks good' }
    );

    await signatoryApprovalApi.approve(22, 'HRM OK', true);
    expect(hrmPost).toHaveBeenCalledWith(
      '/api/signatory/22/approve/',
      { comments: 'HRM OK' }
    );

    await signatoryApprovalApi.getTaskStatus(36, 'obj-uuid-1');
    expect(erpGet).toHaveBeenCalledWith(
      '/api/system-manager/signatory-layer-approval/get-task-status/',
      { params: { task_content_type_id: 36, task_object_id: 'obj-uuid-1' } }
    );
  });

  it('useCrudTab normalizes nested ERP pagination.total_count and honors companyParamKey', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const tabApi = {
      get: vi.fn().mockResolvedValue({
        pagination: { total_count: 19, total_pages: 2, current_page: 1, page_size: 10 },
        results: [{ id: 'line-1', description: 'Cement' }],
      }),
    };

    let captured = null;
    function TabHarness() {
      captured = useCrudTab(
        {
          key: 'req_lines',
          parentKey: 'requisition_id',
          companyParamKey: 'company',
          modelName: 'Line',
        },
        tabApi,
        { parentRecord: { id: 'req-1', company_id: 'co-7' } }
      );
      return <div>{captured.totalRecords}</div>;
    }

    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <TabHarness />
        </QueryClientProvider>
      );
    });

    for (let i = 0; i < 10 && captured?.totalRecords === 0; i += 1) {
      await act(async () => {
        await new Promise((r) => setTimeout(r, 15));
      });
    }

    expect(tabApi.get).toHaveBeenCalledWith(
      expect.objectContaining({
        requisition_id: 'req-1',
        company: 'co-7',
      })
    );
    expect(captured.totalRecords).toBe(19);
    expect(captured.records).toEqual([{ id: 'line-1', description: 'Cement' }]);

    act(() => root.unmount());
    container.remove();
  });
});

// Verify testKit ERP helpers directly
const sampleErpApi = createCrudApi('/api/accounting/payment', {
  client: erpHttp,
  listPath: '/fetch/',
  detailPath: '/get/',
  createPath: '/create/',
  updatePath: '/update/',
  deletePath: '/delete/',
  updateMethod: 'post',
});

testCrudApi(sampleErpApi, {
  basePath: '/api/accounting/payment',
  client: erpHttp,
  updateMethod: 'post',
  methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
});

const sampleReportConfig = {
  featureName: 'sales-reports',
  isHrm: false,
  companyNameKey: 'company_name',
  apiBasePath: '/api/sales/reports',
};
const sampleReportApi = createReportApi('/api/sales/reports', { baseUrl: ERP_BASE_URL });

testReportHubConfig(sampleReportConfig, sampleReportApi, {
  isHrm: false,
  sampleSlug: 'sales-register',
});
