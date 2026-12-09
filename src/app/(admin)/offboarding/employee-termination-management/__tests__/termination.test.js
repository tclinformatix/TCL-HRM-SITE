import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { TERMINATION_CONFIG } from '../config/module.config';
import { terminationApi } from '../utils/terminationApi';
import { terminationSchema, editTerminationSchema } from '../config/form.config';

let mockSearchParams = new URLSearchParams();
const mockRouter = { push: vi.fn(), replace: vi.fn(), back: vi.fn() };
const mockParams = { id: '77' };
const mockNavHistory = { getFallbackUrl: (url) => url || '/', goBack: vi.fn() };
const mockLayoutContext = { theme: 'light' };

vi.mock('next/navigation', () => ({
  useParams: () => mockParams,
  useRouter: () => mockRouter,
  usePathname: () => '/offboarding/employee-termination-management/77',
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
    root,
    queryClient: qc,
    rerender: async (nextElement) => {
      await act(async () => {
        root.render(React.createElement(QueryClientProvider, { client: qc }, nextElement));
      });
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

describe('Employee Termination Management Module (Refactored)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams();
  });
  // 1. Generalized Config Test
  testModuleConfig(TERMINATION_CONFIG);

  // 2. Generalized API Contract Test
  testCrudApi(terminationApi, {
    basePath: TERMINATION_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  // 3. Generalized Zod Schema Validation Test
  testZodSchema(terminationSchema, {
    validPayload: {
      employee: '101',
      termination_type: 'termination_by_company',
      termination_reason: 'performance_issues',
      initiated_by: 'hr_department',
      notice_period_type: '1',
      actual_notice_period_days: 30,
      notice_period_start_date: '2026-10-15',
    },
    invalidCases: [
      {
        description: 'missing employee selection',
        payload: {
          employee: '',
          termination_type: 'termination_by_company',
          termination_reason: 'performance_issues',
          notice_period_type: '1',
          actual_notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'employee',
        expectedError: 'required',
      },
      {
        description: 'missing termination type',
        payload: {
          employee: '101',
          termination_type: '',
          termination_reason: 'performance_issues',
          notice_period_type: '1',
          actual_notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'termination_type',
        expectedError: 'required',
      },
      {
        description: 'missing termination reason',
        payload: {
          employee: '101',
          termination_type: 'termination_by_company',
          termination_reason: '',
          notice_period_type: '1',
          actual_notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'termination_reason',
        expectedError: 'required',
      },
      {
        description: 'reason is Other but reason_details is empty',
        payload: {
          employee: '101',
          termination_type: 'termination_by_company',
          termination_reason: 'other',
          reason_details: '',
          notice_period_type: '1',
          actual_notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'reason_details',
        expectedError: 'Reason details are required',
      },
      {
        description: 'mutual agreement but settlement_amount is missing or 0',
        payload: {
          employee: '101',
          termination_type: 'mutual_agreement',
          termination_reason: 'mutual_decision',
          notice_period_type: '1',
          actual_notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
          settlement_amount: 0,
          employee_agreement: true,
        },
        expectedPath: 'settlement_amount',
        expectedError: 'Settlement amount is required',
      },
      {
        description: 'mutual agreement but employee_agreement is false',
        payload: {
          employee: '101',
          termination_type: 'mutual_agreement',
          termination_reason: 'mutual_decision',
          notice_period_type: '1',
          actual_notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
          settlement_amount: 50000,
          employee_agreement: false,
        },
        expectedPath: 'employee_agreement',
        expectedError: 'Employee agreement is required',
      },
      {
        description: 'employee selection is null',
        payload: {
          employee: null,
          termination_type: 'termination_by_company',
          termination_reason: 'performance_issues',
          notice_period_type: '1',
          actual_notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'employee',
        expectedError: 'required',
      },
      {
        description: 'employee selection is omitted',
        payload: {
          termination_type: 'termination_by_company',
          termination_reason: 'performance_issues',
          notice_period_type: '1',
          actual_notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'employee',
        expectedError: 'required',
      },
      {
        description: 'notice period policy is null',
        payload: {
          employee: '101',
          termination_type: 'termination_by_company',
          termination_reason: 'performance_issues',
          notice_period_type: null,
          actual_notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'notice_period_type',
        expectedError: 'required',
      },
      {
        description: 'actual notice period days is cleared (empty string)',
        payload: {
          employee: '101',
          termination_type: 'termination_by_company',
          termination_reason: 'performance_issues',
          notice_period_type: '1',
          actual_notice_period_days: '',
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'actual_notice_period_days',
        expectedError: 'Notice period days must be a number.',
      },
      {
        description: 'actual notice period days is null',
        payload: {
          employee: '101',
          termination_type: 'termination_by_company',
          termination_reason: 'performance_issues',
          notice_period_type: '1',
          actual_notice_period_days: null,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'actual_notice_period_days',
        expectedError: 'Notice period days must be a number.',
      },
      {
        description: 'actual notice period days exceeds 365',
        payload: {
          employee: '101',
          termination_type: 'termination_by_company',
          termination_reason: 'performance_issues',
          notice_period_type: '1',
          actual_notice_period_days: 500,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'actual_notice_period_days',
        expectedError: 'cannot exceed 365 days',
      },
    ],
  });

  it('accepts explicit 0 notice days, defaults undefined to 30, and preserves blank optional amounts', () => {
    const base = {
      employee: '101',
      termination_type: 'termination_by_company',
      termination_reason: 'performance_issues',
      notice_period_type: '1',
      notice_period_start_date: '2026-10-15',
    };

    const zeroNum = terminationSchema.safeParse({ ...base, actual_notice_period_days: 0 });
    expect(zeroNum.success).toBe(true);
    expect(zeroNum.data.actual_notice_period_days).toBe(0);

    const zeroStr = terminationSchema.safeParse({ ...base, actual_notice_period_days: '0' });
    expect(zeroStr.success).toBe(true);
    expect(zeroStr.data.actual_notice_period_days).toBe(0);

    const omitted = terminationSchema.safeParse({ ...base, payment_in_lieu_amount: '' });
    expect(omitted.success).toBe(true);
    expect(omitted.data.actual_notice_period_days).toBe(30);
    expect(omitted.data.payment_in_lieu_amount).toBe('');

    const numericIds = terminationSchema.safeParse({
      ...base,
      employee: 101,
      notice_period_type: 1,
      actual_notice_period_days: 30,
    });
    expect(numericIds.success).toBe(true);
    expect(numericIds.data.employee).toBe('101');
    expect(numericIds.data.notice_period_type).toBe('1');
  });

  // 4. Details Sections Config Test
  describe('Termination Details Sections Config', () => {
    it('returns the 4 standard full-width details sections', async () => {
      const { buildTerminationDetailsSections } = await import(
        '../config/detail.config'
      );

      const mockDetails = {
        id: 42,
        status: 'draft',
        status_display: 'Draft',
        termination_type: 'termination_by_company',
        termination_type_display: 'Termination by Company',
        termination_reason: 'performance_issues',
        termination_reason_display: 'Performance Issues',
        initiated_by: 'hr_department',
        initiated_by_display: 'HR Department',
        initiated_by_user: 'HR Admin',
        initiation_date: '2026-10-01',
        notice_period_type_display: 'Standard 30 Days',
        standard_notice_period_days: 30,
        actual_notice_period_days: 30,
        notice_period_start_date: '2026-10-05',
        last_working_day: '2026-11-04',
        effective_date: '2026-11-05',
        payment_in_lieu_amount: 15000,
        settlement_amount: null,
        employee_agreement: false,
        reason_details: 'Underperformance during probation review.',
        employee_comments: 'Understood.',
        termination_letter: 'https://cdn.example.com/letter.pdf',
        supporting_documents: null,
        employee_details: {
          employee_full_name: 'Jane Doe',
          employee_id: 'EMP-0042',
          employee_department_name: 'Engineering',
          employee_designation_name: 'Software Engineer',
          employee_status: 'Active',
        },
      };

      const sections = buildTerminationDetailsSections(mockDetails);
      expect(sections).toHaveLength(4);
      expect(sections[0].title).toBe('Employee Profile');
      expect(sections[1].title).toBe('Termination Terms & Timeline');
      expect(sections[2].title).toBe('Financial & Agreement Overview');
      expect(sections[3].title).toBe('Statement, Comments & Documents');

      // Profile assertions
      const profileFields = sections[0].fields;
      expect(profileFields.find((f) => f.label === 'Full Name')?.value).toBe('Jane Doe');
      expect(profileFields.find((f) => f.label === 'Employee ID')?.value).toBe('EMP-0042');

      // Timeline assertions
      const timelineFields = sections[1].fields;
      expect(timelineFields.find((f) => f.label === 'Status')?.value).toBe('Draft');
      expect(timelineFields.find((f) => f.label === 'Termination Type')?.value).toBe('Termination by Company');

      // Financial assertions
      const financeFields = sections[2].fields;
      expect(financeFields.find((f) => f.label === 'Payment in Lieu Amount')?.value).toBe(15000);
      expect(financeFields.find((f) => f.label === 'Settlement Amount')?.hidden).toBe(true);

      // Statement assertions
      const docFields = sections[3].fields;
      expect(docFields.find((f) => f.label === 'Reason Details')?.value).toBe(
        'Underperformance during probation review.'
      );
      expect(docFields.find((f) => f.label === 'Termination Letter')?.value).toBe(
        'https://cdn.example.com/letter.pdf'
      );
    });
  });

  // 5. Canonical Actions Confirmation Modal Contract Test
  describe('Canonical Actions Confirmation Modal Contract', () => {
    it('ensures workflow destructive/state-changing actions (cancel, submit) require confirmation modals', async () => {
      const { CANONICAL_ACTIONS } = await import('@/core/components/details/canonicalActions');

      const cancelAction = CANONICAL_ACTIONS.cancel;
      expect(cancelAction).toBeDefined();
      expect(cancelAction.confirm).toBeDefined();
      expect(typeof cancelAction.confirm.title).toBe('string');
      expect(typeof cancelAction.confirm.message).toBe('string');
      expect(cancelAction.confirm.variant).toBe('danger');

      const submitAction = CANONICAL_ACTIONS.submit;
      expect(submitAction).toBeDefined();
      expect(submitAction.confirm).toBeDefined();
      expect(typeof submitAction.confirm.title).toBe('string');
      expect(typeof submitAction.confirm.message).toBe('string');
    });

    it('ensures non-mutating actions (edit, history) do not have confirmation modals', async () => {
      const { CANONICAL_ACTIONS } = await import('@/core/components/details/canonicalActions');

      expect(CANONICAL_ACTIONS.edit.confirm).toBeUndefined();
      expect(CANONICAL_ACTIONS.history.confirm).toBeUndefined();
    });

    it('resolves draft record actions correctly via partitionActions', async () => {
      const { partitionActions } = await import('@/core/components/details/resolveAction');

      const mockRecord = { id: 10, status: 'draft', can_submit: true, can_cancel: true, can_edit: true };
      const handlers = {
        edit: () => {},
        submit: () => {},
        cancel: () => {},
        history: () => {},
      };

      const { primaryActions, dropdownActions } = partitionActions(['edit', 'submit', 'cancel', 'history'], {
        record: mockRecord,
        can: { update: true, submit: true, cancel: true, auditView: true },
        handlers,
      });

      // Submit is a primary action
      const submitAction = primaryActions.find((a) => a.key === 'submit');
      expect(submitAction).toBeDefined();
      expect(submitAction?.confirm?.title).toBe('Submit Record');

      // Edit and Cancel are in dropdown
      const cancelAction = dropdownActions.find((a) => a.key === 'cancel');
      expect(cancelAction).toBeDefined();
      expect(cancelAction?.confirm?.title).toBe('Cancel Record');

      const editAction = dropdownActions.find((a) => a.key === 'edit');
      expect(editAction).toBeDefined();
    });
  });

  // 6. Production Details-to-Edit Company ID Handoff Contract Test
  describe('Details Page Company ID Contract', () => {
    it('delivers record from CrudDetailsPage and requests company-scoped utils with company_id 5 in real EditTerminationModal', async () => {
      const { default: CrudDetailsPage } = await import('@/core/components/details/CrudDetailsPage');
      const { default: EditTerminationModal } = await import('../modals/EditTerminationModal');
      const { TERMINATION_DETAIL_CONFIG } = await import('../config/detail.config');
      const { http } = await import('@/utils/httpClient');

      mockSearchParams = new URLSearchParams('company=99');
      const mockRecord = {
        id: 77,
        company_id: 5,
        company: 9,
        status: 'draft',
        status_display: 'Draft',
        termination_type: 'termination_by_company',
        termination_reason: 'performance_issues',
        initiated_by: 'hr_department',
        notice_period_type: 1,
        actual_notice_period_days: 30,
        notice_period_start_date: '2026-10-15',
        employee_details: { employee_id: 'EMP-01', employee_full_name: 'Alex Morgan' },
      };

      let deliveredRecord = null;
      function RecordCaptureModal({ record }) {
        deliveredRecord = record;
        return null;
      }

      const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
      qc.setQueryData([TERMINATION_CONFIG.queryKey, 'details', '77'], mockRecord);

      const pageMounted = await mountWithQueryClient(
        React.createElement(CrudDetailsPage, {
          config: TERMINATION_CONFIG,
          detailConfig: TERMINATION_DETAIL_CONFIG,
          api: { ...terminationApi, getById: vi.fn().mockResolvedValue(mockRecord) },
          recordId: '77',
          EditModal: RecordCaptureModal,
        }),
        qc
      );
      try {
        expect(deliveredRecord?.company_id).toBe(5);
      } finally {
        await pageMounted.unmount();
      }

      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({
        companies: [
          { id: 99, name: 'Active Co' },
          { id: 9, name: 'Fallback Co' },
          { id: 5, name: 'Record Co' },
        ],
        termination_policies: [{ id: 1, notice_period_name: 'Standard 30 Days', notice_period_days: 30 }],
      });

      const modalMounted = await mountWithQueryClient(
        React.createElement(EditTerminationModal, {
          show: true,
          onHide: vi.fn(),
          record: mockRecord,
          onSubmit: vi.fn(),
        })
      );
      try {
        await vi.waitFor(() => {
          const policyCall = getSpy.mock.calls.find(
            ([url, cfg]) =>
              String(url).includes('/utils/') && cfg?.params?.termination_policy === 'true'
          );
          expect(policyCall).toBeDefined();
          expect(policyCall[1].params.company_id).toBe('5');
        });
      } finally {
        await modalMounted.unmount();
        getSpy.mockRestore();
      }
    });
  });

  // 7. Workflow Actions Contract Test
  describe('Workflow Actions HTTP Contract', () => {
    it('executes submit via POST and cancel via PATCH', async () => {
      const { http } = await import('@/utils/httpClient');
      const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({ id: 10, status: 'submitted' });
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValueOnce({ id: 10, status: 'cancelled' });

      await terminationApi.submit(10);
      expect(postSpy).toHaveBeenCalledWith(
        expect.stringContaining('/employee-termination-management/10/submit/')
      );

      await terminationApi.cancel(10);
      expect(patchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/employee-termination-management/10/cancel/')
      );
    });
  });

  // 8. Real DRF Details Response Structure Alignment
  describe('Real DRF Details Response Structure Alignment', () => {
    it('detects signatory data using hasSignatoryData helper on real wrapped HRM payload', async () => {
      const { hasSignatoryData } = await import('@/components/signatory/SignatoryCard');

      const signatoryDetails = {
        success: true,
        overall_status: 'Pending',
        data: {
          '1': [{ pk: 1613, status: 'Pending' }],
        },
      };

      expect(hasSignatoryData(signatoryDetails)).toBe(true);
      expect(hasSignatoryData(null)).toBe(false);
      expect(hasSignatoryData({})).toBe(false);
      expect(hasSignatoryData({ success: true, data: {} })).toBe(false);
    });
  });

  // 9. Edit Schema & Zod v4 Resolver Isolation
  describe('Edit Schema & Zod v4 Resolver Isolation', () => {
    it('allows editTerminationSchema without re-specifying employee and rejects null policy ID', () => {
      const validEditPayload = {
        termination_type: 'termination_by_company',
        termination_reason: 'performance_issues',
        notice_period_type: '1',
        actual_notice_period_days: 30,
        notice_period_start_date: '2026-10-15',
      };
      expect(editTerminationSchema.safeParse(validEditPayload).success).toBe(true);
      expect(
        editTerminationSchema.safeParse({ ...validEditPayload, employee: null }).success
      ).toBe(true);
      expect(
        editTerminationSchema.safeParse({ ...validEditPayload, notice_period_type: null }).success
      ).toBe(false);
    });

    it('universal zodResolver gracefully returns nested errors for Zod v4 without throwing', async () => {
      const { zodResolver } = await import('@/utils/zodResolver');

      const resolver = zodResolver(terminationSchema);
      const res = await resolver({ employee: '' });

      expect(res.values).toEqual({});
      expect(res.errors.employee).toBeDefined();
      expect(res.errors.employee.message).toBe('Employee selection is required.');
    });
  });

  // 10. Canonical Details Page Configuration Contract
  describe('TERMINATION_DETAIL_CONFIG Contract', () => {
    it('defines actions matching canonical workflow', async () => {
      const { TERMINATION_DETAIL_CONFIG } = await import('../config/detail.config');
      expect(TERMINATION_DETAIL_CONFIG.actions).toEqual(['edit', 'submit', 'cancel', 'history']);
    });

    it('resolves title, subtitle, and status consistently', async () => {
      const { TERMINATION_DETAIL_CONFIG } = await import('../config/detail.config');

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

      expect(TERMINATION_DETAIL_CONFIG.title(mockRecord)).toBe('John Doe - Termination');
      expect(TERMINATION_DETAIL_CONFIG.title({})).toBe('Termination Record');
      expect(TERMINATION_DETAIL_CONFIG.subtitle(mockRecord)).toContain('EMP-100');
      expect(TERMINATION_DETAIL_CONFIG.subtitle(mockRecord)).toContain('Engineering • Lead Developer');
      expect(TERMINATION_DETAIL_CONFIG.status(mockRecord)).toBe('Pending Review');
      expect(TERMINATION_DETAIL_CONFIG.stats).toHaveLength(4);
    });

    it('builds details sections directly via detailConfig.sections with collapsible: true', async () => {
      const { TERMINATION_DETAIL_CONFIG } = await import('../config/detail.config');
      const sections = TERMINATION_DETAIL_CONFIG.sections({
        employee_details: { employee_full_name: 'Jane Doe', employee_id: 'EMP-101' },
      });
      expect(sections).toHaveLength(4);
      expect(sections[0].title).toBe('Employee Profile');
      expect(sections[0].collapsible).toBe(true);
      expect(sections[0].defaultCollapsed).toBe(false);
      expect(sections[1].title).toBe('Termination Terms & Timeline');
      expect(sections[1].collapsible).toBe(true);
      expect(sections[1].defaultCollapsed).toBe(false);
      expect(sections[2].title).toBe('Financial & Agreement Overview');
      expect(sections[2].collapsible).toBe(true);
      expect(sections[2].defaultCollapsed).toBe(false);
      expect(sections[3].title).toBe('Statement, Comments & Documents');
      expect(sections[3].collapsible).toBe(true);
      expect(sections[3].defaultCollapsed).toBe(false);
    });
  });

  // 11. Table Configuration Contract
  describe('Table Configuration Hook Contract', () => {
    it('provides standard table columns only (Actions Inheritance Protocol)', async () => {
      const { buildTerminationTableConfig } = await import(
        '../hooks/useTerminationTableConfig'
      );
      const result = buildTerminationTableConfig();

      expect(result.actions).toBeUndefined();
      expect(TERMINATION_CONFIG.listActions).toEqual(['view', 'history']);

      const columnKeys = result.columns.map((c) => c.key);
      expect(columnKeys).toContain('employee');
      expect(columnKeys).toContain('termination_type');
      expect(columnKeys).toContain('termination_reason');
      expect(columnKeys).toContain('initiated_by');
      expect(columnKeys).toContain('initiation_date');
      expect(columnKeys).toContain('notice_period_type');
      expect(columnKeys).toContain('last_working_day');
      expect(columnKeys).toContain('status');
    });
  });

  // 12. Dedicated Modals Contract
  describe('Dedicated Modals Contract', () => {
    it('exports all dedicated modals as React functional components with valid imports', async () => {
      const { default: CreateTerminationModal } = await import(
        '../modals/CreateTerminationModal'
      );
      const { default: EditTerminationModal } = await import(
        '../modals/EditTerminationModal'
      );

      expect(typeof CreateTerminationModal).toBe('function');
      expect(typeof EditTerminationModal).toBe('function');
    });

    it('preserves unsaved edits in EditTerminationModal when a new same-ID record object arrives and resets on record ID change', async () => {
      const { http } = await import('@/utils/httpClient');
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({});
      const { default: EditTerminationModal } = await import(
        '../modals/EditTerminationModal'
      );

      const baseRecord = {
        id: 77,
        company_id: 5,
        status: 'draft',
        status_display: 'Draft',
        termination_type: 'termination_by_company',
        termination_reason: 'performance_issues',
        initiated_by: 'hr_department',
        notice_period_type: 1,
        actual_notice_period_days: 30,
        notice_period_start_date: '2026-10-15',
        employee_comments: 'Original note',
        employee_details: { employee_id: 'EMP-01', employee_full_name: 'Alex Morgan' },
      };

      const mounted = await mountWithQueryClient(
        React.createElement(EditTerminationModal, {
          show: true,
          onHide: vi.fn(),
          record: baseRecord,
          onSubmit: vi.fn(),
        })
      );

      try {
        const textarea = document.body.querySelector('textarea[name="employee_comments"]');
        expect(textarea).not.toBeNull();
        expect(textarea.value).toBe('Original note');

        // Simulate user typing an unsaved comment
        await act(async () => {
          const setter = Object.getOwnPropertyDescriptor(
            window.HTMLTextAreaElement.prototype,
            'value'
          ).set;
          setter.call(textarea, 'Unsaved draft comment');
          textarea.dispatchEvent(new Event('input', { bubbles: true }));
          textarea.dispatchEvent(new Event('change', { bubbles: true }));
        });
        expect(textarea.value).toBe('Unsaved draft comment');

        // Parent passes a new object reference with the SAME record.id
        await mounted.rerender(
          React.createElement(EditTerminationModal, {
            show: true,
            onHide: vi.fn(),
            record: { ...baseRecord, employee_comments: 'Refetched note' },
            onSubmit: vi.fn(),
          })
        );
        expect(
          document.body.querySelector('textarea[name="employee_comments"]').value
        ).toBe('Unsaved draft comment');

        // Switching to a DIFFERENT record.id resets the form
        await mounted.rerender(
          React.createElement(EditTerminationModal, {
            show: true,
            onHide: vi.fn(),
            record: { ...baseRecord, id: 78, employee_comments: 'Different record note' },
            onSubmit: vi.fn(),
          })
        );
        expect(
          document.body.querySelector('textarea[name="employee_comments"]').value
        ).toBe('Different record note');
      } finally {
        await mounted.unmount();
        getSpy.mockRestore();
      }
    });
  });

  // 13. Date Badge and Calculation Contract
  describe('DateBadge and Date Calculation Contract', () => {
    it('renders DateBadge with value, date alias, or children properly', async () => {
      const { default: DateBadge } = await import('@/components/ui/DateBadge');
      expect(typeof DateBadge).toBe('function');

      // Test empty cases return dash placeholder
      const emptyResult = DateBadge({ value: null });
      expect(emptyResult.props.className).toContain('text-muted');
      expect(emptyResult.props.children).toBe('—');

      // Test date alias prop is accepted and formats as DD-MM-YYYY
      const badgeWithDate = DateBadge({ date: '2026-11-16' });
      expect(badgeWithDate.props.children).toBe('16-11-2026');

      // Test value prop is accepted and formats as DD-MM-YYYY
      const badgeWithValue = DateBadge({ value: '2026-11-16' });
      expect(badgeWithValue.props.children).toBe('16-11-2026');
    });
  });
});
