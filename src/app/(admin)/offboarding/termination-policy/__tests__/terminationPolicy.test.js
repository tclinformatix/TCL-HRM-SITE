import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { showToast } from '@/utils/toast';

import { TERMINATION_POLICY_CONFIG } from '../config/module.config';
import { terminationPolicyApi } from '../utils/terminationPolicyApi';
import { terminationPolicySchema, editTerminationPolicySchema } from '../config/form.config';

let mockSearchParams = new URLSearchParams();
const mockRouter = { push: vi.fn(), replace: vi.fn(), back: vi.fn() };
const mockParams = { id: '7' };
const mockNavHistory = { getFallbackUrl: (url) => url || '/', goBack: vi.fn() };
const mockLayoutContext = { theme: 'light' };

vi.mock('next/navigation', () => ({
  useParams: () => mockParams,
  useRouter: () => mockRouter,
  usePathname: () => '/offboarding/termination-policy/7',
  useSearchParams: () => mockSearchParams,
}));

vi.mock('@/context/PermissionsStore', () => ({
  useFeaturePermissions: vi.fn(() => ({
    loading: false,
    can: { view: true, create: true, update: true, delete: true, auditView: true },
  })),
}));

vi.mock('@/context/NavigationHistoryContext', () => ({
  useNavigationHistory: () => mockNavHistory,
}));

vi.mock('@/context/useLayoutContext', () => ({
  useLayoutContext: () => mockLayoutContext,
}));

vi.mock('@/core/hooks/useRecordActions', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    ModuleActionModals: () => null,
  };
});

async function mountWithQueryClient(element, queryClient) {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const qc =
    queryClient ||
    new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
    });
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);

  try {
    await act(async () => {
      root.render(React.createElement(QueryClientProvider, { client: qc }, element));
    });
  } catch (err) {
    try {
      await act(async () => {
        root.unmount();
      });
    } finally {
      qc.clear();
      container.remove();
    }
    throw err;
  }

  return {
    container,
    queryClient: qc,
    unmount: async () => {
      await act(async () => {
        root.unmount();
      });
      qc.clear();
      container.remove();
    },
  };
}

describe('Termination Policy Module (Refactored)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams();
  });
  // 1. Generalized Config Contract Test
  testModuleConfig(TERMINATION_POLICY_CONFIG);

  // 2. Generalized API Contract Test
  testCrudApi(terminationPolicyApi, {
    basePath: TERMINATION_POLICY_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  // 3. Generalized Zod Schema Validation Test
  testZodSchema(terminationPolicySchema, {
    validPayload: {
      company: 1,
      notice_period_name: 'Standard Notice Period',
      notice_period_days: 30,
      description: 'Standard 30 days notice',
    },
    invalidCases: [
      {
        description: 'missing company selection',
        payload: {
          company: '',
          notice_period_name: 'Standard Notice Period',
          notice_period_days: 30,
        },
        expectedPath: 'company',
        expectedError: 'required',
      },
      {
        description: 'non-numeric company selection',
        payload: {
          company: 'abc',
          notice_period_name: 'Standard Notice Period',
          notice_period_days: 30,
        },
        expectedPath: 'company',
        expectedError: 'Company selection is required.',
      },
      {
        description: 'omitted company selection',
        payload: {
          notice_period_name: 'Standard Notice Period',
          notice_period_days: 30,
        },
        expectedPath: 'company',
        expectedError: 'Company selection is required.',
      },
      {
        description: 'missing notice period name',
        payload: {
          company: 1,
          notice_period_name: '',
          notice_period_days: 30,
        },
        expectedPath: 'notice_period_name',
        expectedError: 'required',
      },
      {
        description: 'whitespace-only notice period name',
        payload: {
          company: 1,
          notice_period_name: '   ',
          notice_period_days: 30,
        },
        expectedPath: 'notice_period_name',
        expectedError: 'required',
      },
      {
        description: 'notice period days exceeds 365',
        payload: {
          company: 1,
          notice_period_name: 'Long Period',
          notice_period_days: 400,
        },
        expectedPath: 'notice_period_days',
        expectedError: 'cannot exceed 365 days',
      },
      {
        description: 'notice period days is cleared (empty string)',
        payload: {
          company: 1,
          notice_period_name: 'Cleared Period',
          notice_period_days: '',
        },
        expectedPath: 'notice_period_days',
        expectedError: 'Notice period days must be a number.',
      },
      {
        description: 'notice period days is null',
        payload: {
          company: 1,
          notice_period_name: 'Null Period',
          notice_period_days: null,
        },
        expectedPath: 'notice_period_days',
        expectedError: 'Notice period days must be a number.',
      },
      {
        description: 'notice period days is negative',
        payload: {
          company: 1,
          notice_period_name: 'Negative Period',
          notice_period_days: -5,
        },
        expectedPath: 'notice_period_days',
        expectedError: 'at least 0 days',
      },
    ],
  });

  it('accepts explicit 0 notice days and defaults undefined to 30', () => {
    const zeroRes = terminationPolicySchema.safeParse({
      company: 1,
      notice_period_name: 'Immediate',
      notice_period_days: '0',
    });
    expect(zeroRes.success).toBe(true);
    expect(zeroRes.data.notice_period_days).toBe(0);

    const defaultRes = terminationPolicySchema.safeParse({
      company: 1,
      notice_period_name: 'Default',
    });
    expect(defaultRes.success).toBe(true);
    expect(defaultRes.data.notice_period_days).toBe(30);
  });

  // 4. Details Sections Config Test
  describe('Termination Policy Details Sections Config', () => {
    it('returns the 2 standard policy details sections', async () => {
      const { buildTerminationPolicyDetailsSections } = await import(
        '../config/detail.config'
      );

      const mockDetails = {
        id: 5,
        notice_period_name: 'Executive Termination Policy',
        notice_period_days: 60,
        company_name: 'TCL Informatix Ltd',
        termination_count: 3,
        description: 'Policy for executive staff',
        created_at: '2026-01-01',
        updated_at: '2026-02-01',
      };

      const sections = buildTerminationPolicyDetailsSections(mockDetails);
      expect(sections).toHaveLength(2);
      expect(sections[0].title).toBe('Policy Specifications');
      expect(sections[1].title).toBe('Policy Notes & Guidelines');

      // Check fields
      const specFields = sections[0].fields;
      expect(specFields.find((f) => f.label === 'Policy Name')?.value).toBe('Executive Termination Policy');
      expect(specFields.find((f) => f.label === 'Notice Duration')?.value).toBe('60 Calendar Days');
      expect(specFields.find((f) => f.label === 'Associated Company')?.value).toBe('TCL Informatix Ltd');
      expect(specFields.find((f) => f.label === 'Usage in Offboarding')?.value).toContain('3 termination records');

      const descField = sections[1].fields[0];
      expect(descField.value).toBe('Policy for executive staff');
    });
  });

  // 5. Canonical Actions Confirmation Modal Contract Test
  describe('Canonical Actions Confirmation Modal Contract', () => {
    it('ensures delete action requires confirmation modal', async () => {
      const { CANONICAL_ACTIONS } = await import('@/core/components/details/canonicalActions');

      const deleteAction = CANONICAL_ACTIONS.delete;
      expect(deleteAction).toBeDefined();
      expect(deleteAction.confirm).toBeDefined();
      expect(typeof deleteAction.confirm.title).toBe('string');
      expect(typeof deleteAction.confirm.message).toBe('string');
      expect(deleteAction.confirm.variant).toBe('danger');
    });

    it('ensures non-mutating actions (edit, history) do not have confirmation modals', async () => {
      const { CANONICAL_ACTIONS } = await import('@/core/components/details/canonicalActions');

      expect(CANONICAL_ACTIONS.edit.confirm).toBeUndefined();
      expect(CANONICAL_ACTIONS.history.confirm).toBeUndefined();
    });

    it('resolves policy actions correctly via partitionActions', async () => {
      const { partitionActions } = await import('@/core/components/details/resolveAction');

      const mockRecord = { id: 10, notice_period_name: 'Test Policy', can_delete: true, can_edit: true };
      const handlers = {
        edit: () => {},
        delete: () => {},
        history: () => {},
      };

      const { primaryActions, dropdownActions } = partitionActions(['edit', 'delete', 'history'], {
        record: mockRecord,
        can: { update: true, delete: true, auditView: true },
        handlers,
      });

      const editAction = dropdownActions.find((a) => a.key === 'edit');
      expect(editAction).toBeDefined();

      const deleteAction = dropdownActions.find((a) => a.key === 'delete');
      expect(deleteAction).toBeDefined();
      expect(deleteAction?.confirm?.title).toBe('Delete Record');
    });
  });

  // 6. Production Details-to-Edit Company ID Contract Test
  describe('Details Page Company ID Contract', () => {
    it('passes policy company from CrudDetailsPage into EditModal and prioritizes it over URL company', async () => {
      const { default: CrudDetailsPage } = await import('@/core/components/details/CrudDetailsPage');
      const { useCompanySolver } = await import('@/core/hooks/useCompanySolver');
      const { TERMINATION_POLICY_DETAIL_CONFIG } = await import('../config/detail.config');

      mockSearchParams = new URLSearchParams('company=99');
      const mockRecord = {
        id: 7,
        company: 3,
        notice_period_name: 'Standard Termination Policy',
        notice_period_days: 30,
      };
      const mockApi = {
        ...terminationPolicyApi,
        getById: vi.fn().mockResolvedValue(mockRecord),
        getUtils: vi.fn().mockResolvedValue({
          companies: [
            { id: 99, name: 'Active Co' },
            { id: 3, name: 'Policy Co' },
          ],
        }),
      };

      let resolved = null;
      function SpyEditModal({ record }) {
        const { companyId } = useCompanySolver({
          utilsApi: mockApi.getUtils,
          companyId: record?.company_id || record?.company,
          enabled: Boolean(record),
        });
        resolved = { recordCompany: record?.company, solvedCompanyId: companyId };
        return null;
      }

      const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      qc.setQueryData([TERMINATION_POLICY_CONFIG.queryKey, 'details', '7'], mockRecord);

      const mounted = await mountWithQueryClient(
        React.createElement(CrudDetailsPage, {
          config: TERMINATION_POLICY_CONFIG,
          detailConfig: TERMINATION_POLICY_DETAIL_CONFIG,
          api: mockApi,
          recordId: '7',
          EditModal: SpyEditModal,
        }),
        qc
      );
      try {
        expect(resolved).toEqual({ recordCompany: 3, solvedCompanyId: '3' });
      } finally {
        await mounted.unmount();
      }
    });
  });

  // 7. Production Details Workflow & Dynamic Backend Toast Test
  describe('Generalized TanStack Details Workflow Contract', () => {
    it('invokes the production delete workflow handler and emits a success toast', async () => {
      const { useCrudDetails } = await import('@/core');
      const mockApi = {
        getById: vi.fn().mockResolvedValue({ id: 7 }),
        delete: vi.fn().mockResolvedValueOnce({ detail: 'Policy deleted successfully.' }),
      };

      let captured = null;
      function Harness() {
        captured = useCrudDetails({
          config: TERMINATION_POLICY_CONFIG,
          api: mockApi,
          recordId: '7',
          queryOptions: { enabled: false },
        });
        return null;
      }

      const mounted = await mountWithQueryClient(React.createElement(Harness));
      try {
        await act(async () => {
          await captured.handlers.delete();
        });
        expect(mockApi.delete).toHaveBeenCalledWith('7');
        expect(showToast).toHaveBeenCalledWith(
          `${TERMINATION_POLICY_CONFIG.modelName} deleted successfully.`,
          'success'
        );
      } finally {
        await mounted.unmount();
      }
    });
  });

  // 8. Edit Schema & Zod v4 Resolver Isolation
  describe('Edit Schema & Zod v4 Resolver Isolation', () => {
    it('allows editTerminationPolicySchema without re-specifying company', () => {
      const validEditPayload = {
        notice_period_name: 'Updated Policy',
        notice_period_days: 45,
      };
      const result = editTerminationPolicySchema.safeParse(validEditPayload);
      expect(result.success).toBe(true);
    });

    it('universal zodResolver gracefully returns nested errors for Zod v4 without throwing', async () => {
      const { zodResolver } = await import('@/utils/zodResolver');

      const resolver = zodResolver(terminationPolicySchema);
      const res = await resolver({ company: '' });

      expect(res.values).toEqual({});
      expect(res.errors.company).toBeDefined();
      expect(res.errors.company.message).toBe('Company selection is required.');
    });
  });

  // 9. Canonical Details Page Configuration Contract
  describe('TERMINATION_POLICY_DETAIL_CONFIG Contract', () => {
    it('defines actions matching canonical policy workflow', async () => {
      const { TERMINATION_POLICY_DETAIL_CONFIG } = await import('../config/detail.config');
      expect(TERMINATION_POLICY_DETAIL_CONFIG.actions).toEqual(['edit', 'delete', 'history']);
    });

    it('resolves title and subtitle consistently', async () => {
      const { TERMINATION_POLICY_DETAIL_CONFIG } = await import('../config/detail.config');

      const mockRecord = {
        notice_period_name: 'Executive Termination Policy',
        notice_period_days: 60,
        company_name: 'TCL Informatix Ltd',
      };

      expect(TERMINATION_POLICY_DETAIL_CONFIG.title(mockRecord)).toBe('Executive Termination Policy');
      expect(TERMINATION_POLICY_DETAIL_CONFIG.subtitle(mockRecord)).toContain('TCL Informatix Ltd');
      expect(TERMINATION_POLICY_DETAIL_CONFIG.subtitle(mockRecord)).toContain('60 Days Notice');
    });

    it('builds details sections directly via detailConfig.sections with collapsible: true', async () => {
      const { TERMINATION_POLICY_DETAIL_CONFIG } = await import('../config/detail.config');
      const sections = TERMINATION_POLICY_DETAIL_CONFIG.sections({
        notice_period_name: 'Standard Policy',
        notice_period_days: 30,
      });
      expect(sections).toHaveLength(2);
      expect(sections[0].title).toBe('Policy Specifications');
      expect(sections[0].collapsible).toBe(true);
      expect(sections[0].defaultCollapsed).toBe(false);
      expect(sections[1].title).toBe('Policy Notes & Guidelines');
      expect(sections[1].collapsible).toBe(true);
      expect(sections[1].defaultCollapsed).toBe(false);
    });
  });

  // 10. Table Configuration Contract
  describe('Table Configuration Hook Contract', () => {
    it('provides standard table columns only (Actions Inheritance Protocol)', async () => {
      const { buildTerminationPolicyTableConfig } = await import(
        '../hooks/useTerminationPolicyTableConfig'
      );
      const result = buildTerminationPolicyTableConfig();

      expect(result.actions).toBeUndefined();
      expect(TERMINATION_POLICY_CONFIG.listActions).toEqual(['view', 'history']);

      const columnKeys = result.columns.map((c) => c.key);
      expect(columnKeys).toContain('notice_period_name');
      expect(columnKeys).toContain('notice_period_days');
      expect(columnKeys).toContain('termination_count');
      expect(columnKeys).toContain('description');
    });
  });

  // 11. Dedicated Modals Contract
  describe('Dedicated Modals Contract', () => {
    it('exports all dedicated modals as React functional components with valid imports', async () => {
      const { default: CreateTerminationPolicyModal } = await import(
        '../modals/CreateTerminationPolicyModal'
      );
      const { default: EditTerminationPolicyModal } = await import(
        '../modals/EditTerminationPolicyModal'
      );

      expect(typeof CreateTerminationPolicyModal).toBe('function');
      expect(typeof EditTerminationPolicyModal).toBe('function');
    });
  });
});
