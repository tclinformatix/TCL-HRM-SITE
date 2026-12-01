import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { showToast } from '@/utils/toast';

import { MY_RESIGNATION_CONFIG } from '../config/module.config';
import { myResignationRequestApi } from '../utils/myResignationRequestApi';
import { myResignationRequestSchema, editMyResignationRequestSchema } from '../config/form.config';

let mockSearchParams = new URLSearchParams();
const mockRouter = { push: vi.fn(), replace: vi.fn(), back: vi.fn() };
const mockParams = { id: '25' };
const mockNavHistory = { getFallbackUrl: (url) => url || '/', goBack: vi.fn() };
const mockLayoutContext = { theme: 'light' };
let mockCompanyFilterState = {
  companies: [],
  companyId: '',
  loading: false,
  handleCompanyChange: vi.fn(),
};

vi.mock('next/navigation', () => ({
  useParams: () => mockParams,
  useRouter: () => mockRouter,
  usePathname: () => '/offboarding/my-resignation-requests/25',
  useSearchParams: () => mockSearchParams,
}));

vi.mock('@/context/PermissionsStore', () => ({
  useFeaturePermissions: vi.fn(() => ({
    loading: false,
    can: { view: true, create: true, update: true, submit: true, cancel: true },
  })),
}));

vi.mock('@/context/NavigationHistoryContext', () => ({
  useNavigationHistory: () => mockNavHistory,
}));

vi.mock('@/context/useLayoutContext', () => ({
  useLayoutContext: () => mockLayoutContext,
}));

vi.mock('@/hooks/useCompanyFilter', () => ({
  default: vi.fn(() => mockCompanyFilterState),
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

describe('My Resignation Requests Module (Refactored)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams();
    mockCompanyFilterState = {
      companies: [],
      companyId: '',
      loading: false,
      handleCompanyChange: vi.fn(),
    };
  });
  // 1. Generalized Config Test
  testModuleConfig(MY_RESIGNATION_CONFIG);

  // 2. Generalized API Contract Test
  testCrudApi(myResignationRequestApi, {
    basePath: MY_RESIGNATION_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  // 3. Generalized Zod Schema Validation Test
  testZodSchema(myResignationRequestSchema, {
    validPayload: {
      resignation_reason: 'CAREER_GROWTH',
      notice_period_type: '1',
      notice_period_days: 30,
      notice_period_start_date: '2026-10-15',
    },
    invalidCases: [
      {
        description: 'missing resignation reason',
        payload: {
          resignation_reason: '',
          notice_period_type: '1',
          notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'resignation_reason',
        expectedError: 'required',
      },
      {
        description: 'reason is Other but reason_details is empty',
        payload: {
          resignation_reason: 'other',
          reason_details: '',
          notice_period_type: '1',
          notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'reason_details',
        expectedError: 'Reason details are required',
      },
      {
        description: 'notice policy is payment in lieu (slug) but amount is 0',
        payload: {
          resignation_reason: 'BETTER_OFFER',
          notice_period_type: 'payment_in_lieu',
          payment_in_lieu_amount: 0,
          notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'payment_in_lieu_amount',
        expectedError: 'Valid payment amount is required',
      },
      {
        description: 'notice policy is payment in lieu (numeric policy ID) but amount is empty',
        payload: {
          resignation_reason: 'BETTER_OFFER',
          notice_period_type: '5',
          is_payment_in_lieu: true,
          payment_in_lieu_amount: '',
          notice_period_days: 0,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'payment_in_lieu_amount',
        expectedError: 'Valid payment amount is required',
      },
      {
        description: 'notice period days is cleared (empty string)',
        payload: {
          resignation_reason: 'BETTER_OFFER',
          notice_period_type: '1',
          notice_period_days: '',
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'notice_period_days',
        expectedError: 'Notice period days must be a number.',
      },
      {
        description: 'notice period days is null',
        payload: {
          resignation_reason: 'BETTER_OFFER',
          notice_period_type: '1',
          notice_period_days: null,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'notice_period_days',
        expectedError: 'Notice period days must be a number.',
      },
      {
        description: 'notice period policy is null',
        payload: {
          resignation_reason: 'BETTER_OFFER',
          notice_period_type: null,
          notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'notice_period_type',
        expectedError: 'required',
      },
      {
        description: 'notice period policy is whitespace only',
        payload: {
          resignation_reason: 'BETTER_OFFER',
          notice_period_type: '   ',
          notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'notice_period_type',
        expectedError: 'required',
      },
      {
        description: 'notice period days exceeds 365',
        payload: {
          resignation_reason: 'BETTER_OFFER',
          notice_period_type: '1',
          notice_period_days: 500,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'notice_period_days',
        expectedError: 'cannot exceed 365 days',
      },
    ],
  });

  it('accepts explicit 0 notice days, defaults undefined to 30, and preserves blank optional payment_in_lieu_amount', () => {
    const base = {
      resignation_reason: 'CAREER_GROWTH',
      notice_period_type: '1',
      notice_period_start_date: '2026-10-15',
    };

    const zeroRes = myResignationRequestSchema.safeParse({ ...base, notice_period_days: '0' });
    expect(zeroRes.success).toBe(true);
    expect(zeroRes.data.notice_period_days).toBe(0);

    const defaultRes = myResignationRequestSchema.safeParse({ ...base, payment_in_lieu_amount: '' });
    expect(defaultRes.success).toBe(true);
    expect(defaultRes.data.notice_period_days).toBe(30);
    expect(defaultRes.data.payment_in_lieu_amount).toBe('');

    const numericPolicy = myResignationRequestSchema.safeParse({
      ...base,
      notice_period_type: 3,
      notice_period_days: 30,
    });
    expect(numericPolicy.success).toBe(true);
    expect(numericPolicy.data.notice_period_type).toBe('3');
  });

  // 4. Details Sections Config Test
  describe('My Resignation Details Sections Config', () => {
    it('returns the standard details sections', async () => {
      const { buildMyResignationDetailsSections } = await import(
        '../config/detail.config'
      );

      const mockDetails = {
        id: 12,
        notice_period_type: 'standard',
        resignation_reason_display: 'Career Growth',
      };

      const sections = buildMyResignationDetailsSections(mockDetails);
      expect(sections).toHaveLength(2);
      expect(sections[0].title).toBe('Resignation Terms & Timeline');
      expect(sections[1].title).toBe('Statement & Comments');

      // Check conditional visibility of lieu amount
      const termsSection = sections[0];
      const lieuField = termsSection.fields.find((f) => f.label === 'Payment in Lieu Amount');
      expect(lieuField?.hidden).toBe(true);
    });

    it('unhides payment in lieu amount when notice_period_type is payment_in_lieu', async () => {
      const { buildMyResignationDetailsSections } = await import(
        '../config/detail.config'
      );

      const mockDetails = {
        id: 13,
        notice_period_type: 'payment_in_lieu',
        payment_in_lieu_amount: 50000,
      };

      const sections = buildMyResignationDetailsSections(mockDetails);
      const termsSection = sections[0];
      const lieuField = termsSection.fields.find((f) => f.label === 'Payment in Lieu Amount');
      expect(lieuField?.hidden).toBe(false);
    });

    it('includes Employee Profile card if employee_details is present', async () => {
      const { buildMyResignationDetailsSections } = await import(
        '../config/detail.config'
      );

      const mockDetails = {
        id: 14,
        employee_details: {
          employee_full_name: 'John Doe',
          employee_id: 'EMP-001',
          employee_department_name: 'IT',
          employee_designation_name: 'Developer',
        },
      };

      const sections = buildMyResignationDetailsSections(mockDetails);
      expect(sections).toHaveLength(3);
      expect(sections[0].title).toBe('Employee Profile');
      expect(sections[1].title).toBe('Resignation Terms & Timeline');
      expect(sections[2].title).toBe('Statement & Comments');
    });
  });

  // 5. Canonical Actions Confirmation Modal Contract Test
  describe('Canonical Actions Confirmation Modal Contract', () => {
    it('ensures all mutating actions (submit, approve, reject, cancel, reverse, delete) require confirmation modal', async () => {
      const { CANONICAL_ACTIONS } = await import('@/components/details/canonicalActions');

      const mutatingActions = ['submit', 'approve', 'reject', 'cancel', 'reverse', 'delete'];

      mutatingActions.forEach((actionKey) => {
        const action = CANONICAL_ACTIONS[actionKey];
        expect(action, `Action ${actionKey} should be defined in CANONICAL_ACTIONS`).toBeDefined();
        expect(action.confirm, `Action ${actionKey} must have a confirm configuration`).toBeDefined();
        expect(typeof action.confirm.title).toBe('string');
        expect(typeof action.confirm.message).toBe('string');
        expect(typeof action.confirm.confirmLabel).toBe('string');
        expect(typeof action.confirm.variant).toBe('string');
      });
    });

    it('ensures non-mutating actions (edit, history, exportPdf) do not have confirmation modals', async () => {
      const { CANONICAL_ACTIONS } = await import('@/components/details/canonicalActions');

      const nonMutatingActions = ['edit', 'history', 'exportPdf'];

      nonMutatingActions.forEach((actionKey) => {
        const action = CANONICAL_ACTIONS[actionKey];
        expect(action, `Action ${actionKey} should be defined in CANONICAL_ACTIONS`).toBeDefined();
        expect(action.confirm, `Action ${actionKey} should not have a confirm configuration`).toBeUndefined();
      });
    });

    it('preserves confirm configuration when actions are resolved and partitioned', async () => {
      const { partitionActions } = await import('@/components/details/resolveAction');

      const mockRecord = { status: 'DRAFT', can_submit: true, can_cancel: true, can_edit: true };
      const handlers = {
        submit: () => {},
        cancel: () => {},
        edit: () => {},
      };

      const { primaryActions, dropdownActions } = partitionActions(['submit', 'cancel', 'edit'], {
        record: mockRecord,
        can: { submit: true, cancel: true, update: true },
        handlers,
      });

      const submitAction = primaryActions.find((a) => a.key === 'submit');
      expect(submitAction).toBeDefined();
      expect(submitAction?.confirm?.title).toBe('Submit Record');

      const cancelAction = dropdownActions.find((a) => a.key === 'cancel');
      expect(cancelAction).toBeDefined();
      expect(cancelAction?.confirm?.title).toBe('Cancel Record');

      const editAction = dropdownActions.find((a) => a.key === 'edit');
      expect(editAction).toBeDefined();
      expect(editAction?.confirm).toBeUndefined();
    });
  });

  // 6. Production Company Wiring (List & Details) Contract Test
  describe('Details Page Company ID Contract', () => {
    it('passes API company_id from CrudDetailsPage into EditModal and prioritizes it over active URL company', async () => {
      const { default: CrudDetailsPage } = await import('@/core/components/details/CrudDetailsPage');
      const { useCompanySolver } = await import('@/core/hooks/useCompanySolver');
      const { MY_RESIGNATION_DETAIL_CONFIG } = await import('../config/detail.config');

      mockSearchParams = new URLSearchParams('company=99');
      const mockRecord = {
        id: 23,
        company_id: 42,
        status: 'draft',
        resignation_reason_display: 'Career Growth',
      };

      const mockApi = {
        ...myResignationRequestApi,
        getById: vi.fn().mockResolvedValue(mockRecord),
        getUtils: vi.fn().mockResolvedValue({
          companies: [
            { id: 99, name: 'Active Company' },
            { id: 42, name: 'Record Company' },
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
        resolved = { recordCompanyId: record?.company_id, solvedCompanyId: companyId };
        return null;
      }

      const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      qc.setQueryData([MY_RESIGNATION_CONFIG.queryKey, 'details', '23'], mockRecord);

      const mounted = await mountWithQueryClient(
        React.createElement(CrudDetailsPage, {
          config: MY_RESIGNATION_CONFIG,
          detailConfig: MY_RESIGNATION_DETAIL_CONFIG,
          api: mockApi,
          recordId: '23',
          EditModal: SpyEditModal,
        }),
        qc
      );
      try {
        expect(resolved).toEqual({
          recordCompanyId: 42,
          solvedCompanyId: '42',
        });
      } finally {
        await mounted.unmount();
      }
    });
  });

  // 7. Production Details Workflow & Dynamic Backend Toast Test
  describe('Generalized TanStack Details Workflow Contract', () => {
    it('invokes the production submit workflow handler and emits the backend response message via showToast', async () => {
      const { useDetailsWorkflow } = await import('@/hooks/useDetailsWorkflow');
      const mockApi = {
        submit: vi.fn().mockResolvedValueOnce({ detail: 'Resignation request submitted for approval.' }),
        cancel: vi.fn().mockResolvedValueOnce({ message: 'Resignation cancelled successfully.' }),
      };

      let captured = null;
      function Harness() {
        captured = useDetailsWorkflow({
          config: MY_RESIGNATION_CONFIG,
          api: mockApi,
          recordId: '25',
        });
        return null;
      }

      const mounted = await mountWithQueryClient(React.createElement(Harness));
      try {
        await act(async () => {
          await captured.handlers.submit();
        });
        expect(mockApi.submit).toHaveBeenCalledWith('25');
        expect(showToast).toHaveBeenCalledWith(
          'Resignation request submitted for approval.',
          'success'
        );

        await act(async () => {
          await captured.handlers.cancel();
        });
        expect(mockApi.cancel).toHaveBeenCalledWith('25');
        expect(showToast).toHaveBeenCalledWith('Resignation cancelled successfully.', 'success');
      } finally {
        await mounted.unmount();
      }
    });
  });

  // 8. Synthetic DRF Details Response Structure Alignment Test
  describe('Synthetic DRF Details Response Structure Alignment', () => {
    const samplePayload = {
      id: 25,
      company_id: '1',
      employee_details: {
        employee_id: 'EMP-2042',
        employee_full_name: 'Samira Patel',
        employee_status: 'Active',
        employee_department_name: 'Operations',
        employee_designation_name: 'Field Specialist',
      },
      resignation_reason: 'family_reasons',
      resignation_reason_display: 'Family Reasons',
      reason_details: null,
      status: 'pending',
      status_display: 'Pending',
      submission_date: '2026-10-08',
      notice_period_type: 3,
      notice_period_type_display: 'Extended Notice Period',
      notice_period_policy_days: 30,
      standard_notice_period_days: 30,
      actual_notice_period_days: 15,
      notice_period_start_date: '2026-10-08',
      last_working_day: '2026-10-23',
      payment_in_lieu_amount: '0.00',
      resignation_letter: 'https://cdn.example.com/media/letter.png',
      employee_comments: null,
      signatory_details: {
        success: true,
        overall_status: 'Pending',
        data: {
          '1': [{ pk: 501, status: 'Pending' }],
        },
      },
      can_edit: false,
      can_cancel: false,
      can_submit: false,
    };

    it('maps all details sections strictly from backend response without fallbacks', async () => {
      const { buildMyResignationDetailsSections } = await import(
        '../config/detail.config'
      );

      const sections = buildMyResignationDetailsSections(samplePayload);

      // Section 1: Employee Profile (present because employee_details is present)
      const profile = sections[0].fields;
      expect(profile.find((f) => f.label === 'Full Name')?.value).toBe('Samira Patel');
      expect(profile.find((f) => f.label === 'Employee ID')?.value).toBe('EMP-2042');
      expect(profile.find((f) => f.label === 'Department')?.value).toBe('Operations');
      expect(profile.find((f) => f.label === 'Designation')?.value).toBe('Field Specialist');
      expect(profile.find((f) => f.label === 'Employee Status')?.value).toBe('Active');

      // Section 2: Terms & Timeline
      const terms = sections[1].fields;
      expect(terms.find((f) => f.label === 'Status')?.value).toBe('Pending');
      expect(terms.find((f) => f.label === 'Resignation Reason')?.value).toBe('Family Reasons');
      expect(terms.find((f) => f.label === 'Notice Period Type')?.value).toBe(
        'Extended Notice Period'
      );
      expect(terms.find((f) => f.label === 'Standard Notice Period')?.value).toBe('30 Days');
      expect(terms.find((f) => f.label === 'Actual Notice Period')?.value).toBe('15 Days');
      expect(terms.find((f) => f.label === 'Payment in Lieu Amount')?.hidden).toBe(true);

      // Section 3: Attachment filename preserves image extension instead of forcing .pdf
      const statement = sections[2].fields;
      expect(statement.find((f) => f.label === 'Attached Resignation Letter')?.fileName).toBe(
        'resignation_letter_EMP-2042.png'
      );
    });

    it('has isHrm configured as true in MY_RESIGNATION_CONFIG', () => {
      expect(MY_RESIGNATION_CONFIG.isHrm).toBe(true);
    });

    it('detects signatory data using hasSignatoryData helper on wrapped HRM payload', async () => {
      const { hasSignatoryData } = await import('@/components/signatory/SignatoryCard');
      expect(hasSignatoryData(samplePayload.signatory_details)).toBe(true);
      expect(hasSignatoryData(null)).toBe(false);
      expect(hasSignatoryData({})).toBe(false);
      expect(hasSignatoryData({ success: true, data: {} })).toBe(false);
    });

    it('strictly respects explicit can_edit, can_cancel, can_submit flags from backend', async () => {
      const { resolveAction } = await import('@/components/details/resolveAction');

      const handlers = {
        edit: () => {},
        cancel: () => {},
        submit: () => {},
      };

      const editResolved = resolveAction('edit', { record: samplePayload, handlers });
      expect(editResolved).toBeNull();

      const cancelResolved = resolveAction('cancel', { record: samplePayload, handlers });
      expect(cancelResolved).toBeNull();

      const submitResolved = resolveAction('submit', { record: samplePayload, handlers });
      expect(submitResolved).toBeNull();
    });

    it('editMyResignationRequestSchema validates correctly and rejects null policy ID', () => {
      const validEditPayload = {
        resignation_reason: 'family_reasons',
        notice_period_type: '3',
        notice_period_days: 30,
        notice_period_start_date: '2026-10-08',
      };
      expect(editMyResignationRequestSchema.safeParse(validEditPayload).success).toBe(true);
      expect(
        editMyResignationRequestSchema.safeParse({ ...validEditPayload, notice_period_type: null })
          .success
      ).toBe(false);
    });

    it('universal zodResolver gracefully returns nested errors for Zod v4 without throwing', async () => {
      const { zodResolver } = await import('@/utils/zodResolver');

      const resolver = zodResolver(myResignationRequestSchema);
      const res = await resolver({ resignation_reason: '' });

      expect(res.values).toEqual({});
      expect(res.errors.resignation_reason).toBeDefined();
      expect(res.errors.resignation_reason.message).toBe('Resignation reason is required.');
    });
  });

  // 10. Production Self-Service List Readiness (No Company Gate) Contract
  describe('Table Title and Pagination Readiness Contract', () => {
    it('loads records via production useCrudList without waiting for a company selection', async () => {
      const { useCrudList } = await import('@/core/hooks/useCrudList');
      const mockApi = {
        ...myResignationRequestApi,
        get: vi.fn().mockResolvedValueOnce({
          count: 1,
          total_pages: 1,
          current_page: 1,
          page_size: 20,
          next: null,
          previous: null,
          results: [{ id: 10, status: 'draft' }],
        }),
      };

      let captured = null;
      function Harness() {
        captured = useCrudList(MY_RESIGNATION_CONFIG, mockApi);
        return null;
      }

      const mounted = await mountWithQueryClient(React.createElement(Harness));
      try {
        await vi.waitFor(() => {
          expect(captured.tableProps.data).toHaveLength(1);
        });

        expect(mockApi.get).toHaveBeenCalledTimes(1);
        expect(mockApi.get.mock.calls[0][0]).not.toHaveProperty('company_id');
        expect(captured.tableProps.requireCompany).toBe(false);
        expect(captured.tableProps.company).toBeUndefined();
      } finally {
        await mounted.unmount();
      }
    });
  });

  // 11. Canonical Details Page Configuration Contract
  describe('MY_RESIGNATION_DETAIL_CONFIG Contract', () => {
    it('defines actions matching backend self-service workflow (without history)', async () => {
      const { MY_RESIGNATION_DETAIL_CONFIG } = await import('../config/detail.config');
      expect(MY_RESIGNATION_DETAIL_CONFIG.actions).toEqual(['edit', 'submit', 'cancel']);
      expect(MY_RESIGNATION_CONFIG.requireCompany).toBe(false);
    });

    it('resolves title, subtitle, and status consistently', async () => {
      const { MY_RESIGNATION_DETAIL_CONFIG } = await import('../config/detail.config');

      const mockRecord = {
        status: 'pending',
        status_display: 'Pending Review',
        resignation_reason_display: 'Better Offer',
        employee_details: {
          employee_full_name: 'John Doe',
          employee_id: 'EMP-100',
          employee_department_name: 'Engineering',
          employee_designation_name: 'Lead Developer',
        },
      };

      expect(MY_RESIGNATION_DETAIL_CONFIG.title(mockRecord)).toBe('My Resignation Request - Better Offer');
      expect(MY_RESIGNATION_DETAIL_CONFIG.subtitle(mockRecord)).toContain('EMP-100');
      expect(MY_RESIGNATION_DETAIL_CONFIG.subtitle(mockRecord)).toContain('Engineering • Lead Developer');
      expect(MY_RESIGNATION_DETAIL_CONFIG.status(mockRecord)).toBe('Pending Review');
    });

    it('builds details sections directly via detailConfig.sections', async () => {
      const { MY_RESIGNATION_DETAIL_CONFIG } = await import('../config/detail.config');
      const sections = MY_RESIGNATION_DETAIL_CONFIG.sections({
        employee_details: { employee_full_name: 'Jane Doe', employee_id: 'EMP-101' },
      });
      expect(sections).toHaveLength(3);
      expect(sections[0].title).toBe('Employee Profile');
      expect(sections[1].title).toBe('Resignation Terms & Timeline');
      expect(sections[2].title).toBe('Statement & Comments');
    });
  });

  // 12. Table Configuration Contract
  describe('Table Configuration Hook Contract', () => {
    it('provides standard table columns only (Actions Inheritance Protocol)', async () => {
      const { buildMyResignationRequestTableConfig } = await import(
        '../hooks/useMyResignationRequestTableConfig'
      );
      const result = buildMyResignationRequestTableConfig();

      expect(result.actions).toBeUndefined();
      expect(MY_RESIGNATION_CONFIG.listActions).toEqual(['view']);

      const columnKeys = result.columns.map((c) => c.key);
      expect(columnKeys).toContain('resignation_reason');
      expect(columnKeys).toContain('notice_period_type');
      expect(columnKeys).toContain('submission_date');
      expect(columnKeys).toContain('last_working_day');
      expect(columnKeys).toContain('status');
    });
  });

  // 13. Dedicated Modals Contract
  describe('Dedicated Modals Contract', () => {
    it('exports all dedicated modals as React functional components with valid imports', async () => {
      const { default: CreateMyResignationRequestModal } = await import(
        '../modals/CreateMyResignationRequestModal'
      );
      const { default: EditMyResignationRequestModal } = await import(
        '../modals/EditMyResignationRequestModal'
      );

      expect(typeof CreateMyResignationRequestModal).toBe('function');
      expect(typeof EditMyResignationRequestModal).toBe('function');
    });
  });
});
