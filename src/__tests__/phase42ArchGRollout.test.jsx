// @vitest-environment jsdom
import React, { act } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { erpHttp } from '@/core';

import {
  shouldShowCoaEntityFields,
  buildAccountFormSchema,
  getDefaultAccountValues,
  normalizeAccountPayload,
} from '@/app/(admin)/accounting/chart-of-accounts/config/form.config';
import { accountApi } from '@/app/(admin)/accounting/chart-of-accounts/utils/accountApi';
import {
  portfolioApi,
  programApi,
} from '@/app/(admin)/planning-forecasting/structure/utils/structureApi';
import HierarchyTab from '@/app/(admin)/planning-forecasting/structure/_features/hierarchy/HierarchyTab';
import SelectWorkBreakdownModal from '@/app/(admin)/project-management/boq-management/boq-items/modals/SelectWorkBreakdownModal';
import { boqLineItemApi } from '@/app/(admin)/project-management/boq-management/boq-items/utils/boqItemApi';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const mockRouter = { push: vi.fn(), replace: vi.fn(), back: vi.fn() };
const mockSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
  usePathname: () => '/planning-forecasting/structure',
  useSearchParams: () => mockSearchParams,
}));

vi.mock('@/context/PermissionsStore', () => ({
  useFeaturePermissions: () => ({
    loading: false,
    can: { view: true, create: true, update: true, delete: true, auditView: true },
  }),
}));

vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: ({ icon, className }) => <span data-icon={icon} className={className} />,
}));

vi.mock('@/components/planning/EntityLink', () => ({
  default: ({ label, id }) => <span data-testid={`entity-link-${id}`}>{label}</span>,
}));

vi.mock('@/components/planning/AuditHistoryButton', () => ({
  default: () => null,
}));

vi.mock('@/components/ui/AppModal', () => ({
  default: ({ show, title, children }) =>
    show ? (
      <div data-testid="mock-app-modal">
        <div>{title}</div>
        {children}
      </div>
    ) : null,
}));

vi.mock('@/components/form/GlobalDropdown', () => ({
  default: ({ label, value }) => <div data-testid={`dropdown-${label}`}>{value}</div>,
}));

const flushAsync = async () => {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
};

describe('Phase 4.2 — Arch G Rollout (COA, WBS Picker, Structure Hierarchy)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('1. Chart of Accounts (form.config.js + company_uuid API contracts)', () => {
    it('evaluates COA entity field visibility rules across Single, Mother, Entity, and Child contexts', () => {
      expect(shouldShowCoaEntityFields({ isMultiCOA: false })).toBe(false);
      expect(
        shouldShowCoaEntityFields({
          mode: 'create',
          isMultiCOA: true,
          totalAccountCount: 0,
        })
      ).toBe(false);
      expect(
        shouldShowCoaEntityFields({
          mode: 'create',
          isMultiCOA: true,
          totalAccountCount: 5,
          prefilledEntityId: 'MOTHER_COA',
        })
      ).toBe(false);
      expect(
        shouldShowCoaEntityFields({
          mode: 'create',
          isMultiCOA: true,
          totalAccountCount: 5,
          prefilledEntityId: 'LOC-01',
        })
      ).toBe(true);
      expect(
        shouldShowCoaEntityFields({
          mode: 'create',
          isMultiCOA: true,
          totalAccountCount: 5,
          parentAccount: { id: 1, coa_entity_id: 'LOC-01' },
        })
      ).toBe(true);
      expect(
        shouldShowCoaEntityFields({
          mode: 'create',
          isMultiCOA: true,
          totalAccountCount: 5,
          parentAccount: { id: 1, coa_entity_id: null },
        })
      ).toBe(false);
    });

    it('validates create/edit schemas and strips hidden entity fields cleanly', () => {
      const createSchema = buildAccountFormSchema({
        mode: 'create',
        showEntityFields: false,
      });
      expect(
        createSchema.safeParse({
          code: '',
          name: 'Cash in Hand',
          account_type: 'ASSET',
          normal_balance: 'DEBIT',
          company: 'comp-uuid-1',
        }).success
      ).toBe(true);

      const editSchema = buildAccountFormSchema({
        mode: 'edit',
        showEntityFields: true,
        inheritedEntity: false,
      });
      const editMissingCode = editSchema.safeParse({
        code: '',
        name: 'Cash in Hand',
        account_type: 'ASSET',
        normal_balance: 'DEBIT',
        company: 'comp-uuid-1',
        coa_entity_id: '',
      });
      expect(editMissingCode.success).toBe(false);
      const issuePaths = editMissingCode.error.issues.map((i) => i.path[0]);
      expect(issuePaths).toContain('code');
      expect(issuePaths).toContain('coa_entity_id');

      const defaults = getDefaultAccountValues({
        mode: 'create',
        parentAccount: { id: 10, account_type: 'asset', coa_entity_type: 'LOCATION', coa_entity_id: 'L1' },
        companyId: 'comp-uuid-1',
        isMultiCOA: true,
      });
      expect(defaults).toMatchObject({
        account_type: 'ASSET',
        parent: 10,
        coa_entity_type: 'LOCATION',
        coa_entity_id: 'L1',
      });

      const singlePayload = normalizeAccountPayload(defaults, { showEntityFields: false });
      expect(singlePayload.coa_entity_type).toBeUndefined();
      expect(singlePayload.coa_entity_id).toBeUndefined();

      const multiPayload = normalizeAccountPayload(defaults, { showEntityFields: true });
      expect(multiPayload.coa_entity_type).toBe('LOCATION');
      expect(multiPayload.coa_entity_id).toBe('L1');
    });

    it('preserves company_uuid query contract on accountApi tree endpoints', async () => {
      const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});

      await accountApi.getRoots('uuid-1', { account_type: 'ASSET', is_active: true });
      expect(getSpy).toHaveBeenCalledWith('/api/accounting/account/get-accounts/', {
        params: {
          lazy: 'true',
          company_uuid: 'uuid-1',
          account_type: 'ASSET',
          is_active: true,
        },
      });

      await accountApi.getChildren('uuid-1', 42);
      expect(getSpy).toHaveBeenCalledWith('/api/accounting/account/get-accounts/', {
        params: { lazy: 'true', parent_id: 42, company_uuid: 'uuid-1' },
      });

      await accountApi.getExpandedAll('uuid-1');
      expect(getSpy).toHaveBeenCalledWith('/api/accounting/account/get-accounts/', {
        params: { expand_all: 'true', company_uuid: 'uuid-1' },
      });

      await accountApi.searchAccounts('uuid-1', 'cash');
      expect(getSpy).toHaveBeenCalledWith('/api/accounting/account/search-accounts/', {
        params: { q: 'cash', company_uuid: 'uuid-1' },
      });
    });
  });

  describe('2. Shared WBS Tree Picker (SelectWorkBreakdownModal on useLazyTree)', () => {
    let container;
    let root;

    beforeEach(() => {
      container = document.createElement('div');
      document.body.appendChild(container);
      root = createRoot(container);
    });

    afterEach(() => {
      act(() => {
        root.unmount();
      });
      container.remove();
    });

    it('loads roots lazily, caches child expansion on toggle, and selects chosen WBS node', async () => {
      const hierarchySpy = vi
        .spyOn(boqLineItemApi, 'getWorkBreakdownHierarchy')
        .mockImplementation(async ({ parentId }) => {
          if (!parentId) {
            return {
              work_breakdown: [
                { id: 1, code: 'WBS-01', name: 'Civil Works', has_children: true },
              ],
            };
          }
          return {
            work_breakdown: [
              { id: 2, code: 'WBS-01.1', name: 'Excavation', has_children: false },
            ],
          };
        });

      const onSelect = vi.fn();

      await act(async () => {
        root.render(
          <SelectWorkBreakdownModal
            show={true}
            onHide={vi.fn()}
            onSelect={onSelect}
            companyId="comp-1"
            preselectedProjectCode="PRJ-01"
          />
        );
      });
      await flushAsync();

      expect(container.textContent).toContain('Civil Works');
      expect(hierarchySpy).toHaveBeenCalledTimes(1);

      // Expand root -> loads child Excavation
      const expandBtn = container.querySelector('button[aria-label="Expand branch"]');
      await act(async () => {
        expandBtn.click();
      });
      await flushAsync();
      expect(container.textContent).toContain('Excavation');
      expect(hierarchySpy).toHaveBeenCalledTimes(2);

      // Collapse & re-expand -> uses useLazyTree cache (no 3rd API call)
      const collapseBtn = container.querySelector('button[aria-label="Collapse branch"]');
      await act(async () => {
        collapseBtn.click();
      });
      expect(container.textContent).not.toContain('Excavation');

      const reExpandBtn = container.querySelector('button[aria-label="Expand branch"]');
      await act(async () => {
        reExpandBtn.click();
      });
      expect(container.textContent).toContain('Excavation');
      expect(hierarchySpy).toHaveBeenCalledTimes(2);

      // Click Select on child row
      const selectBtns = Array.from(container.querySelectorAll('button')).filter(
        (b) => b.textContent.trim() === 'Select'
      );
      await act(async () => {
        selectBtns[1].click();
      });
      expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 2, name: 'Excavation' }));
    });
  });

  describe('3. Planning Structure HierarchyTab (erpHttp + multi-level paginated useLazyTree)', () => {
    let container;
    let root;

    beforeEach(() => {
      container = document.createElement('div');
      document.body.appendChild(container);
      root = createRoot(container);
    });

    afterEach(() => {
      act(() => {
        root.unmount();
      });
      container.remove();
    });

    it('uses erpHttp for portfolioApi & programApi and paginates Portfolio -> Programs -> Projects via useLazyTree', async () => {
      const getSpy = vi.spyOn(erpHttp, 'get').mockImplementation(async (url, opts) => {
        if (url.includes('/portfolios/fetch-portfolios/')) {
          return {
            results: [{ id: 10, code: 'PF-01', name: 'Infrastructure', status: 'active' }],
            current_page: 1,
            total_pages: 1,
            count: 1,
          };
        }
        if (url.includes('/programs/fetch-programs/')) {
          const page = opts?.params?.page || 1;
          if (page === 1) {
            return {
              results: [{ id: 100, code: 'PG-01', name: 'Bridges Phase 1', status: 'active' }],
              current_page: 1,
              total_pages: 2,
              count: 2,
            };
          }
          return {
            results: [{ id: 101, code: 'PG-02', name: 'Roads Phase 2', status: 'active' }],
            current_page: 2,
            total_pages: 2,
            count: 2,
          };
        }
        if (url.includes('/programs/100/get-program/')) {
          return {
            data: {
              id: 100,
              projects: [{ project_code: 'PRJ-B1', project_name: 'Padma Approach' }],
            },
          };
        }
        return {};
      });

      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      });

      await act(async () => {
        root.render(
          <QueryClientProvider client={queryClient}>
            <HierarchyTab companyId="comp-1" />
          </QueryClientProvider>
        );
      });
      await flushAsync();

      expect(container.textContent).toContain('Infrastructure');

      // Expand Portfolio -> loads page 1 of Programs + Load More Programs button
      const pfToggle = container.querySelector('[role="button"]');
      await act(async () => {
        pfToggle.click();
      });
      await flushAsync();

      expect(container.textContent).toContain('Bridges Phase 1');
      expect(container.textContent).toContain('Load More Programs');

      // Load page 2 of Programs
      const loadMoreBtn = Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Load More Programs')
      );
      await act(async () => {
        loadMoreBtn.click();
      });
      await flushAsync();

      expect(container.textContent).toContain('Roads Phase 2');

      // Expand Program 100 -> loads attached project
      const pgToggle = Array.from(container.querySelectorAll('[role="button"]')).find((el) =>
        el.textContent.includes('Bridges Phase 1')
      );
      await act(async () => {
        pgToggle.click();
      });
      await flushAsync();

      expect(container.textContent).toContain('Padma Approach');
      expect(getSpy).toHaveBeenCalledWith(
        '/api/project-management/planning/programs/100/get-program/',
        undefined
      );
    });

    it('exposes erpHttp endpoints on portfolioApi & programApi', async () => {
      const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});
      await programApi.attachProject(5, 'PRJ-01', 2);
      expect(postSpy).toHaveBeenCalledWith(
        '/api/project-management/planning/programs/5/attach-project/',
        { project_code: 'PRJ-01', sort_order: 2 }
      );
      await programApi.detachProject(5, 'PRJ-01');
      expect(postSpy).toHaveBeenCalledWith(
        '/api/project-management/planning/programs/5/detach-project/',
        { project_code: 'PRJ-01' }
      );

      const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
      await portfolioApi.health(9);
      expect(getSpy).toHaveBeenCalledWith(
        '/api/project-management/planning/portfolios/9/get-health/',
        undefined
      );
    });
  });
});
