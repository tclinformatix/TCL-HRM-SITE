import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useWorkspaceList } from '@/core';

let mockSearchParams = new URLSearchParams();
const mockRouter = { replace: vi.fn(), push: vi.fn(), back: vi.fn() };

vi.mock('next/navigation', () => ({
  useSearchParams: () => mockSearchParams,
  useRouter: () => mockRouter,
  usePathname: () => '/planning-forecasting/construction',
}));

vi.mock('@/utils/toast', () => ({
  showToast: vi.fn(),
}));

async function mountHook(hookFn) {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  let latest = null;

  function Harness() {
    latest = hookFn();
    return null;
  }

  await act(async () => {
    root.render(
      <QueryClientProvider client={qc}>
        <Harness />
      </QueryClientProvider>
    );
  });

  return {
    get current() {
      return latest;
    },
    unmount: async () => {
      await act(async () => {
        root.unmount();
      });
      qc.clear();
      container.remove();
    },
  };
}

describe('useWorkspaceList (@/core)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams();
  });

  it('fetches paginated rows via TanStack Query and normalizes DRF pagination', async () => {
    mockSearchParams = new URLSearchParams('tab=billing&sub_tab=ipc&page=2&page_size=25&status=draft');
    const queryFn = vi.fn().mockResolvedValueOnce({
      count: 30,
      current_page: 2,
      total_pages: 2,
      previous: '/api?page=1',
      next: null,
      results: [{ id: 101 }, { id: 102 }],
    });

    const view = await mountHook(() =>
      useWorkspaceList({
        queryKey: ['test-ipc', '1'],
        queryFn,
        enabled: true,
        filterKeys: ['contract', 'status'],
      })
    );

    try {
      await vi.waitFor(async () => {
        await act(async () => {
          await new Promise((r) => setTimeout(r, 0));
        });
        expect(view.current.rows).toHaveLength(2);
      });

      expect(queryFn).toHaveBeenCalledWith({
        page: 2,
        pageSize: 25,
        search: '',
        filters: { status: 'draft' },
      });
      expect(view.current.activeFilterCount).toBe(1);
      expect(view.current.pagination.currentPage).toBe(2);
      expect(view.current.pagination.totalPage).toBe(2);
      expect(view.current.pagination.totalRecords).toBe(30);
    } finally {
      await view.unmount();
    }
  });

  it('cascades dependent filter resets and preserves workspace tab params on change and clear', async () => {
    mockSearchParams = new URLSearchParams('tab=billing&company_id=7&project_code=PRJ-1&contract=12&status=open');

    const view = await mountHook(() =>
      useWorkspaceList({
        queryKey: ['test-cascade'],
        enabled: false,
        filterKeys: ['project_code', 'contract', 'status'],
        dependentFilters: { project_code: ['contract'] },
      })
    );

    try {
      await act(async () => {
        view.current.handleFilterChange('project_code', 'PRJ-2');
      });

      expect(mockRouter.replace).toHaveBeenCalledWith(
        expect.stringContaining('project_code=PRJ-2'),
        { scroll: false }
      );
      const changedUrl = mockRouter.replace.mock.calls[0][0];
      expect(changedUrl).toContain('tab=billing');
      expect(changedUrl).toContain('company_id=7');
      expect(changedUrl).not.toContain('contract=12');
      expect(changedUrl).toContain('page=1');

      mockRouter.replace.mockClear();

      await act(async () => {
        view.current.handleClearFilters();
      });

      const clearedUrl = mockRouter.replace.mock.calls[0][0];
      expect(clearedUrl).toContain('tab=billing');
      expect(clearedUrl).toContain('company_id=7');
      expect(clearedUrl).not.toContain('project_code=');
      expect(clearedUrl).not.toContain('contract=');
      expect(clearedUrl).not.toContain('status=');
    } finally {
      await view.unmount();
    }
  });

  it('sets apiError on 500 server responses', async () => {
    const serverErr = Object.assign(new Error('Internal Server Error'), { status: 500 });
    const queryFn = vi.fn().mockRejectedValueOnce(serverErr);

    const view = await mountHook(() =>
      useWorkspaceList({
        queryKey: ['test-err'],
        queryFn,
        enabled: true,
      })
    );

    try {
      await vi.waitFor(async () => {
        await act(async () => {
          await new Promise((r) => setTimeout(r, 0));
        });
        expect(view.current.apiError).toBe(serverErr);
      });
    } finally {
      await view.unmount();
    }
  });
});
