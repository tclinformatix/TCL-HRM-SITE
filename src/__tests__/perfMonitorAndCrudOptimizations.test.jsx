// @vitest-environment jsdom
import React, { act } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { perfMonitor } from '@/utils/perfMonitor';
import { useCrudList } from '@/core/hooks/useCrudList';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let mockPathname = '/salary-appraisal/hr-salary-appraisal';
let mockSearchParams = new URLSearchParams();
const mockRouterReplace = vi.fn();
const mockRouterPush = vi.fn();

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useSearchParams: () => mockSearchParams,
  useRouter: () => ({
    push: mockRouterPush,
    replace: mockRouterReplace,
    back: vi.fn(),
  }),
}));

vi.mock('nprogress', () => ({
  default: { start: vi.fn(), done: vi.fn() },
}));

vi.mock('@/context/PermissionsStore', () => ({
  useFeaturePermissions: () => ({
    loading: false,
    can: { view: true, create: true, update: true, delete: true },
  }),
}));

const mountWithClient = async (element, queryClient) => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        {element}
      </QueryClientProvider>
    );
  });
  return {
    unmount: async () => {
      await act(async () => {
        root.unmount();
      });
      container.remove();
    },
  };
};

describe('perfMonitor telemetry, logging & alerting', () => {
  beforeEach(() => {
    perfMonitor.clear();
    perfMonitor.setThresholds({
      pageWarnMs: 1000,
      pageAlertMs: 2500,
      apiWarnMs: 500,
      apiAlertMs: 1500,
      longTaskWarnMs: 150,
      longTaskAlertMs: 300,
    });
    perfMonitor.setDebug(false);
    perfMonitor.attachToWindow();
  });

  it('tracks route loads, CRUD phases, slow API alerts, and exposes window.__nexoraPerf', () => {
    const receivedAlerts = [];
    const onAlert = (e) => receivedAlerts.push(e.detail);
    window.addEventListener('nexora:perf-alert', onAlert);

    try {
      perfMonitor.markNavigationStart('/loan/loan-calculator?company=1', 'link-click');
      const record = perfMonitor.recordRouteCommit('/loan/loan-calculator', 'company=1');

      expect(record.route).toBe('/loan/loan-calculator');
      expect(record.type).toBe('soft-nav');

      perfMonitor.recordApiCall({
        url: 'http://hrm.test/api/loan/list/?company_id=1',
        method: 'GET',
        status: 200,
        durationMs: 1800,
        ok: true,
      });

      perfMonitor.recordCrudReady('/loan/loan-calculator', {
        permissionsMs: 5,
        companyUtilsMs: 0,
        listApiMs: 1800,
        totalReadyMs: 2700,
        companyCached: true,
      });

      perfMonitor.recordLongTask(350);
      perfMonitor.recordWebVital({ name: 'LCP', value: 1420, rating: 'good' });

      expect(receivedAlerts.some((a) => a.kind === 'api' && a.level === 'critical')).toBe(true);
      expect(receivedAlerts.some((a) => a.kind === 'page' && a.level === 'critical')).toBe(true);
      expect(receivedAlerts.some((a) => a.kind === 'longtask' && a.level === 'critical')).toBe(true);

      const exported = JSON.parse(window.__nexoraPerf.exportJson());
      expect(exported.pages).toHaveLength(1);
      expect(exported.pages[0].crudPhases.totalReadyMs).toBe(2700);
      expect(exported.apis).toHaveLength(1);
      expect(exported.vitals.LCP.value).toBe(1420);
    } finally {
      window.removeEventListener('nexora:perf-alert', onAlert);
    }
  });
});

describe('useCrudList company waterfall fix & caching', () => {
  beforeEach(() => {
    mockRouterReplace.mockClear();
    mockRouterPush.mockClear();
    mockPathname = '/salary-appraisal/hr-salary-appraisal';
    mockSearchParams = new URLSearchParams();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('starts api.get immediately in parallel when ?company= is already in the URL', async () => {
    mockSearchParams = new URLSearchParams('company=7');

    let resolveUtils;
    const utilsPromise = new Promise((res) => {
      resolveUtils = res;
    });

    const mockApi = {
      getUtils: vi.fn(() => utilsPromise),
      get: vi.fn().mockResolvedValue({
        count: 1,
        results: [{ id: 101, name: 'Appraisal A' }],
      }),
    };

    const config = {
      queryKey: 'test-parallel-company',
      apiBasePath: '/api/test/parallel-company',
      requireCompany: true,
    };

    let captured = null;
    function Harness() {
      captured = useCrudList(config, mockApi);
      return null;
    }

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const mounted = await mountWithClient(<Harness />, qc);

    try {
      // api.get MUST fire even while getUtils is still unresolved!
      await vi.waitFor(() => {
        expect(mockApi.get).toHaveBeenCalledWith(expect.objectContaining({ company_id: '7' }));
        expect(captured.tableProps.data).toHaveLength(1);
      });
      expect(captured.companyLoading).toBe(false);

      // Now resolve getUtils with valid company 7 -> no fallback redirect
      await act(async () => {
        resolveUtils({ companies: [{ id: 7, name: 'Valid Co' }] });
        await utilsPromise;
      });
      expect(mockRouterReplace).not.toHaveBeenCalled();
    } finally {
      await mounted.unmount();
    }
  });

  it('reuses cached companies from React Query across mounts without calling getUtils twice', async () => {
    const mockApi = {
      getUtils: vi.fn().mockResolvedValue({
        companies: [{ id: 3, name: 'Cached Co' }],
      }),
      get: vi.fn().mockResolvedValue({
        count: 1,
        results: [{ id: 201, name: 'Row 1' }],
      }),
    };

    const config = {
      queryKey: 'test-cached-company',
      apiBasePath: '/api/test/cached-company',
      requireCompany: true,
    };

    let captured = null;
    function Harness() {
      captured = useCrudList(config, mockApi);
      return null;
    }

    const sharedClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    // First mount populates cache
    const first = await mountWithClient(<Harness />, sharedClient);
    await vi.waitFor(() => {
      expect(captured.company).toBe('3');
      expect(captured.tableProps.data).toHaveLength(1);
    });
    expect(mockApi.getUtils).toHaveBeenCalledTimes(1);
    await first.unmount();

    // Second mount reuses cached companies immediately with zero extra getUtils calls
    captured = null;
    const second = await mountWithClient(<Harness />, sharedClient);
    try {
      expect(captured.company).toBe('3');
      expect(captured.companyLoading).toBe(false);
      expect(mockApi.getUtils).toHaveBeenCalledTimes(1);
    } finally {
      await second.unmount();
    }
  });

  it('falls back to first valid company if URL ?company= is not in user companies', async () => {
    mockSearchParams = new URLSearchParams('company=999');

    const mockApi = {
      getUtils: vi.fn().mockResolvedValue({
        companies: [{ id: 5, name: 'Allowed Co' }],
      }),
      get: vi.fn().mockResolvedValue({ count: 0, results: [] }),
    };

    const config = {
      queryKey: 'test-invalid-company',
      apiBasePath: '/api/test/invalid-company',
      requireCompany: true,
    };

    let captured = null;
    function Harness() {
      captured = useCrudList(config, mockApi);
      return null;
    }

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const mounted = await mountWithClient(<Harness />, qc);

    try {
      await vi.waitFor(() => {
        expect(captured.company).toBe('5');
      });
      expect(mockRouterReplace).toHaveBeenCalledWith(
        '/salary-appraisal/hr-salary-appraisal?company=5'
      );
    } finally {
      await mounted.unmount();
    }
  });
});
