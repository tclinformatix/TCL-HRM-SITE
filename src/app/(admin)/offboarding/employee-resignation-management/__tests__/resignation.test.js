import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { showToast } from '@/utils/toast';

import { RESIGNATION_CONFIG } from '../config/module.config';
import { resignationApi } from '../utils/resignationApi';
import { resignationSchema, editResignationSchema } from '../config/form.config';

let mockSearchParams = new URLSearchParams();
const mockRouter = { push: vi.fn(), replace: vi.fn(), back: vi.fn() };
const mockParams = { id: '25' };
const mockNavHistory = { getFallbackUrl: (url) => url || '/', goBack: vi.fn() };
const mockLayoutContext = { theme: 'light' };
let mockCompanyFilterState = {
  companies: [{ id: 1, name: 'Test Company' }],
  companyId: '1',
  loading: false,
  handleCompanyChange: vi.fn(),
};

vi.mock('next/navigation', () => ({
  useParams: () => mockParams,
  useRouter: () => mockRouter,
  usePathname: () => '/offboarding/employee-resignation-management/25',
  useSearchParams: () => mockSearchParams,
}));

vi.mock('@/context/PermissionsStore', () => ({
  useFeaturePermissions: vi.fn(() => ({
    loading: false,
    can: { view: true, create: true, update: true, submit: true, cancel: true, auditView: true },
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

describe('Employee Resignation Management Module (Refactored Pilot)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams();
    mockCompanyFilterState = {
      companies: [{ id: 1, name: 'Test Company' }],
      companyId: '1',
      loading: false,
      handleCompanyChange: vi.fn(),
    };
  });
  // 1. Generalized Config Test
  testModuleConfig(RESIGNATION_CONFIG);

  // 2. Generalized API Contract Test
  testCrudApi(resignationApi, {
    basePath: RESIGNATION_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  // 3. Generalized Zod Schema Validation Test
  testZodSchema(resignationSchema, {
    validPayload: {
      employee: '101',
      resignation_reason: 'CAREER_GROWTH',
      notice_period_type: '1',
      notice_period_days: 30,
      notice_period_start_date: '2026-10-15',
    },
    invalidCases: [
      {
        description: 'missing employee selection',
        payload: {
          employee: '',
          resignation_reason: 'CAREER_GROWTH',
          notice_period_type: '1',
          notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'employee',
        expectedError: 'required',
      },
      {
        description: 'missing resignation reason',
        payload: {
          employee: '101',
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
          employee: '101',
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
          employee: '101',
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
          employee: '101',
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
          employee: '101',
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
          employee: '101',
          resignation_reason: 'BETTER_OFFER',
          notice_period_type: '1',
          notice_period_days: null,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'notice_period_days',
        expectedError: 'Notice period days must be a number.',
      },
      {
        description: 'employee selection is null',
        payload: {
          employee: null,
          resignation_reason: 'CAREER_GROWTH',
          notice_period_type: '1',
          notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'employee',
        expectedError: 'required',
      },
      {
        description: 'employee selection is omitted',
        payload: {
          resignation_reason: 'CAREER_GROWTH',
          notice_period_type: '1',
          notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'employee',
        expectedError: 'required',
      },
      {
        description: 'notice period policy is null',
        payload: {
          employee: '101',
          resignation_reason: 'CAREER_GROWTH',
          notice_period_type: null,
          notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'notice_period_type',
        expectedError: 'required',
      },
      {
        description: 'notice period days exceeds 365',
        payload: {
          employee: '101',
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
      employee: '101',
      resignation_reason: 'CAREER_GROWTH',
      notice_period_type: '1',
      notice_period_start_date: '2026-10-15',
    };

    const zeroRes = resignationSchema.safeParse({ ...base, notice_period_days: '0' });
    expect(zeroRes.success).toBe(true);
    expect(zeroRes.data.notice_period_days).toBe(0);

    const defaultRes = resignationSchema.safeParse({ ...base, payment_in_lieu_amount: '' });
    expect(defaultRes.success).toBe(true);
    expect(defaultRes.data.notice_period_days).toBe(30);
    expect(defaultRes.data.payment_in_lieu_amount).toBe('');

    const numericIds = resignationSchema.safeParse({
      ...base,
      employee: 101,
      notice_period_type: 3,
      notice_period_days: 30,
    });
    expect(numericIds.success).toBe(true);
    expect(numericIds.data.employee).toBe('101');
    expect(numericIds.data.notice_period_type).toBe('3');
  });

  // 4. Details Sections Config Test
  describe('Resignation Details Sections Config', () => {
    it('returns the 3 standard full-width details sections', async () => {
      const { buildResignationDetailsSections } = await import(
        '../config/detail.config'
      );

      const mockDetails = {
        id: 12,
        notice_period_type: 'standard',
        employee_details: { employee_full_name: 'John Doe', employee_id: 'EMP-001' },
      };

      const sections = buildResignationDetailsSections(mockDetails);
      expect(sections).toHaveLength(3);
      expect(sections[0].title).toBe('Employee Profile');
      expect(sections[1].title).toBe('Resignation Terms & Timeline');
      expect(sections[2].title).toBe('Statement & Comments');

      // Check conditional visibility of lieu amount
      const termsSection = sections[1];
      const lieuField = termsSection.fields.find((f) => f.label === 'Payment in Lieu Amount');
      expect(lieuField?.hidden).toBe(true);
    });

    it('unhides payment in lieu amount when notice_period_type is payment_in_lieu', async () => {
      const { buildResignationDetailsSections } = await import(
        '../config/detail.config'
      );

      const mockDetails = {
        id: 13,
        notice_period_type: 'payment_in_lieu',
        payment_in_lieu_amount: 50000,
        employee_details: { employee_full_name: 'Jane Doe' },
      };

      const sections = buildResignationDetailsSections(mockDetails);
      const termsSection = sections[1];
      const lieuField = termsSection.fields.find((f) => f.label === 'Payment in Lieu Amount');
      expect(lieuField?.hidden).toBe(false);
    });
  });

  // 5. Paginated Utils & Next URL Dropdown Test
  describe('Paginated Utils & Next URL Handling', () => {
    it('unwraps paginated responses and parses employee options correctly', async () => {
      const { parseDropdownOptions, getDropdownConfig } = await import(
        '@/config/dropdownRegistry'
      );

      const mockUtilsResponse = {
        employees: {
          count: 428,
          next: 'http://hrm.test/api/employee/employee/employee-resignation-management/utils/?employee=true&company_id=1&employees_page=2',
          results: [
            {
              employee_id: 'EMP-1001',
              employee_first_name: 'Alex',
              employee_middle_name: 'Jordan',
              employee_last_name: 'Morgan',
              employee_department__name: 'Operations',
              employee_designation__title: 'Operations Lead',
            },
            {
              employee_id: 'EMP-1002',
              employee_first_name: 'Priya',
              employee_middle_name: '',
              employee_last_name: 'Nair',
              employee_department__name: 'Engineering',
              employee_designation__title: 'Senior Software Engineer',
            },
          ],
        },
      };

      const employeeConfig = getDropdownConfig('employee');
      expect(employeeConfig).toBeDefined();
      expect(employeeConfig.apiKey).toBe('employee');
      expect(employeeConfig.responseKey).toBe('employees');
      expect(employeeConfig.pageParam).toBe('employees_page');
      expect(employeeConfig.searchParam).toBe('employee_search');

      const parsed = parseDropdownOptions(mockUtilsResponse, employeeConfig);
      expect(parsed).toHaveLength(2);
      expect(parsed[0].value).toBe('EMP-1001');
      expect(parsed[0].label).toContain('Alex Jordan Morgan');
      expect(parsed[0].label).toContain('(EMP-1001)');
      expect(parsed[0].label).toContain('- Operations Lead');

      expect(parsed[1].value).toBe('EMP-1002');
      expect(parsed[1].label).toContain('Priya Nair');
      expect(parsed[1].label).toContain('(EMP-1002)');
      expect(parsed[1].label).toContain('- Senior Software Engineer');
    });

    it('maps DRF pagination responses through production useCrudList into tableProps for SmartTableSection', async () => {
      const { useCrudList } = await import('@/core/hooks/useCrudList');
      mockSearchParams = new URLSearchParams('page=1&page_size=5');

      const mockApiResponse = {
        count: 6,
        total_pages: 2,
        current_page: 1,
        page_size: 5,
        next: 'http://hrm.test/api/employee/employee/employee-resignation-management/?page=2&page_size=5',
        previous: null,
        results: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }],
      };

      const mockApi = {
        ...resignationApi,
        get: vi.fn().mockResolvedValueOnce(mockApiResponse),
      };

      let captured = null;
      function Harness() {
        captured = useCrudList(RESIGNATION_CONFIG, mockApi);
        return null;
      }

      const mounted = await mountWithQueryClient(React.createElement(Harness));
      try {
        await vi.waitFor(() => {
          expect(captured.tableProps.data).toHaveLength(5);
        });

        expect(mockApi.get).toHaveBeenCalledWith(
          expect.objectContaining({ company_id: '1', page: 1, page_size: 5 })
        );
        const { pagination } = captured.tableProps;
        expect(pagination.currentPage).toBe(1);
        expect(pagination.totalPage).toBe(2);
        expect(pagination.totalRecords).toBe(6);
        expect(pagination.nextPage).toBe(mockApiResponse.next);
        expect(pagination.next).toBe(mockApiResponse.next);
        expect(pagination.previousPage).toBeNull();
      } finally {
        await mounted.unmount();
      }
    });
  });

  // 6. Canonical Actions Confirmation Modal Contract Test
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

  // 7. Details Page Company ID Resolution Contract Test
  describe('Details Page Company ID Contract', () => {
    it('resolves the record company_id over the active URL company through CrudDetailsPage and useCompanySolver', async () => {
      const { default: CrudDetailsPage } = await import('@/core/components/details/CrudDetailsPage');
      const { useCompanySolver } = await import('@/core/hooks/useCompanySolver');
      const { RESIGNATION_DETAIL_CONFIG } = await import('../config/detail.config');

      // Active company in URL differs from the record's company_id
      mockSearchParams = new URLSearchParams('company=99');
      const mockRecord = {
        id: 23,
        company_id: 42,
        status: 'draft',
        employee_details: {
          employee_id: 'EMP-1001',
          employee_full_name: 'Alex Morgan',
        },
      };

      const mockApi = {
        ...resignationApi,
        getById: vi.fn().mockResolvedValue(mockRecord),
        getUtils: vi.fn().mockResolvedValue({
          companies: [
            { id: 99, name: 'Active Company' },
            { id: 42, name: 'Record Company' },
          ],
        }),
      };

      let resolvedInEditModal = null;
      function SpyEditModal({ record }) {
        const { companyId } = useCompanySolver({
          utilsApi: mockApi.getUtils,
          companyId: record?.company_id || record?.company,
          enabled: Boolean(record),
        });
        resolvedInEditModal = { recordCompanyId: record?.company_id, solvedCompanyId: companyId };
        return null;
      }

      const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      qc.setQueryData([RESIGNATION_CONFIG.queryKey, 'details', '23'], mockRecord);

      const mounted = await mountWithQueryClient(
        React.createElement(CrudDetailsPage, {
          config: RESIGNATION_CONFIG,
          detailConfig: RESIGNATION_DETAIL_CONFIG,
          api: mockApi,
          recordId: '23',
          EditModal: SpyEditModal,
        }),
        qc
      );
      try {
        expect(resolvedInEditModal).toEqual({
          recordCompanyId: 42,
          solvedCompanyId: '42',
        });
      } finally {
        await mounted.unmount();
      }
    });
  });

  // 8. Production Details Workflow & Dynamic Backend Toast Test
  describe('Generalized TanStack Details Workflow Contract', () => {
    it('invokes the production cancel workflow handler and emits the backend response message via showToast', async () => {
      const { useDetailsWorkflow } = await import('@/hooks/useDetailsWorkflow');
      const mockApi = {
        cancel: vi.fn().mockResolvedValueOnce({ message: 'Resignation cancelled successfully.' }),
        submit: vi.fn().mockResolvedValueOnce({ detail: 'Resignation request submitted for approval.' }),
      };

      let captured = null;
      function Harness() {
        captured = useDetailsWorkflow({
          config: RESIGNATION_CONFIG,
          api: mockApi,
          recordId: '25',
        });
        return null;
      }

      const mounted = await mountWithQueryClient(React.createElement(Harness));
      try {
        await act(async () => {
          await captured.handlers.cancel();
        });
        expect(mockApi.cancel).toHaveBeenCalledWith('25');
        expect(showToast).toHaveBeenCalledWith('Resignation cancelled successfully.', 'success');

        await act(async () => {
          await captured.handlers.submit();
        });
        expect(mockApi.submit).toHaveBeenCalledWith('25');
        expect(showToast).toHaveBeenCalledWith(
          'Resignation request submitted for approval.',
          'success'
        );
      } finally {
        await mounted.unmount();
      }
    });
  });

  // 9. Synthetic DRF Details Response Structure Alignment Test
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
      resignation_letter: 'https://cdn.example.com/media/letter.docx?sig=abc',
      employee_comments: null,
      created_by_hr: true,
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
      const { buildResignationDetailsSections } = await import(
        '../config/detail.config'
      );

      const sections = buildResignationDetailsSections(samplePayload);

      // Section 1: Employee Profile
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

      // Section 3: Attachment filename preserves DOCX extension instead of forcing .pdf
      const statement = sections[2].fields;
      expect(statement.find((f) => f.label === 'Attached Resignation Letter')?.fileName).toBe(
        'resignation_letter_EMP-2042.docx'
      );
    });

    it('has isHrm configured as true in RESIGNATION_CONFIG', () => {
      expect(RESIGNATION_CONFIG.isHrm).toBe(true);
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

    it('editResignationSchema permits updating without employee ID and rejects null policy ID', () => {
      const validEditPayload = {
        resignation_reason: 'family_reasons',
        notice_period_type: '3',
        notice_period_days: 30,
        notice_period_start_date: '2026-10-08',
      };
      expect(editResignationSchema.safeParse(validEditPayload).success).toBe(true);
      expect(
        editResignationSchema.safeParse({ ...validEditPayload, employee: null }).success
      ).toBe(true);
      expect(
        editResignationSchema.safeParse({ ...validEditPayload, notice_period_type: null }).success
      ).toBe(false);
    });

    it('universal zodResolver gracefully returns nested errors for Zod v4 without throwing', async () => {
      const { zodResolver } = await import('@/utils/zodResolver');
      const { resignationSchema } = await import('../config/form.config');

      const resolver = zodResolver(resignationSchema);
      const res = await resolver({ employee: '' });

      expect(res.values).toEqual({});
      expect(res.errors.employee).toBeDefined();
      expect(res.errors.employee.message).toBe('Employee selection is required.');
    });
  });

  // 10. Canonical Details Page Configuration Contract
  describe('RESIGNATION_DETAIL_CONFIG Contract', () => {
    it('defines actions matching canonical workflow', async () => {
      const { RESIGNATION_DETAIL_CONFIG } = await import('../config/detail.config');
      expect(RESIGNATION_DETAIL_CONFIG.actions).toEqual(['edit', 'submit', 'cancel', 'history']);
    });

    it('resolves title, subtitle, and status consistently', async () => {
      const { RESIGNATION_DETAIL_CONFIG } = await import('../config/detail.config');

      const mockRecord = {
        status: 'pending',
        status_display: 'Pending Review',
        employee_details: {
          employee_full_name: 'John Doe',
          employee_id: 'EMP-100',
          employee_department_name: 'Engineering',
          employee_designation_name: 'Lead Developer',
        },
      };

      expect(RESIGNATION_DETAIL_CONFIG.title(mockRecord)).toBe('John Doe - Resignation');
      expect(RESIGNATION_DETAIL_CONFIG.subtitle(mockRecord)).toContain('EMP-100');
      expect(RESIGNATION_DETAIL_CONFIG.subtitle(mockRecord)).toContain('Engineering • Lead Developer');
      expect(RESIGNATION_DETAIL_CONFIG.status(mockRecord)).toBe('Pending Review');
    });

    it('builds details sections directly via detailConfig.sections', async () => {
      const { RESIGNATION_DETAIL_CONFIG } = await import('../config/detail.config');
      const sections = RESIGNATION_DETAIL_CONFIG.sections({
        employee_details: { employee_full_name: 'Jane Doe', employee_id: 'EMP-101' },
      });
      expect(sections).toHaveLength(3);
      expect(sections[0].title).toBe('Employee Profile');
      expect(sections[1].title).toBe('Resignation Terms & Timeline');
      expect(sections[2].title).toBe('Statement & Comments');
    });
  });

  // 11. Table Configuration Contract
  describe('Table Configuration Hook Contract', () => {
    it('provides standard table columns only (Actions Inheritance Protocol)', async () => {
      const { buildResignationTableConfig } = await import('../hooks/useResignationTableConfig');
      const result = buildResignationTableConfig();

      expect(result.actions).toBeUndefined();
      expect(RESIGNATION_CONFIG.listActions).toEqual(['view', 'history']);

      const columnKeys = result.columns.map((c) => c.key);
      expect(columnKeys).toContain('employee');
      expect(columnKeys).toContain('resignation_reason');
      expect(columnKeys).toContain('notice_period_type');
      expect(columnKeys).toContain('submission_date');
      expect(columnKeys).toContain('last_working_day');
      expect(columnKeys).toContain('status');
    });
  });

  // 11b. API Param Normalization Contract
  describe('API Param Normalization Contract', () => {
    it('normalizes camelCase companyId/employeeId to snake_case without duplicate keys', async () => {
      const { http } = await import('@/utils/httpClient');
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ companies: [] });

      await resignationApi.getUtils({ companyId: '1', employeeId: 'EMP-1', static: 'true' });
      expect(getSpy).toHaveBeenCalledWith(
        expect.stringContaining('/utils/'),
        { params: { company_id: '1', employee_id: 'EMP-1', static: 'true' } }
      );
      getSpy.mockRestore();
    });
  });

  // 12. Dedicated Modals Contract
  describe('Dedicated Modals Contract', () => {
    it('exports all dedicated modals as React functional components with valid imports', async () => {
      const { default: CreateResignationModal } = await import('../modals/CreateResignationModal');
      const { default: EditResignationModal } = await import('../modals/EditResignationModal');

      expect(typeof CreateResignationModal).toBe('function');
      expect(typeof EditResignationModal).toBe('function');
    });
  });
});

