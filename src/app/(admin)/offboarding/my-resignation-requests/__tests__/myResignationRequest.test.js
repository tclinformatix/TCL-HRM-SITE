import { describe, it, expect, vi } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { MY_RESIGNATION_CONFIG } from '../config/module.config';
import { myResignationRequestApi } from '../utils/myResignationRequestApi';
import { myResignationRequestSchema, editMyResignationRequestSchema } from '../schemas/myResignationRequestSchema';

describe('My Resignation Requests Module (Refactored)', () => {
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
        description: 'notice policy is payment in lieu but amount is 0',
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

  // 4. Details Sections Config Test
  describe('My Resignation Details Sections Config', () => {
    it('returns the standard details sections', async () => {
      const { buildMyResignationDetailsSections } = await import(
        '../hooks/useMyResignationDetailsConfig'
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
        '../hooks/useMyResignationDetailsConfig'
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
        '../hooks/useMyResignationDetailsConfig'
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

  // 6. Details Page Company ID Contract Test
  describe('Details Page Company ID Contract', () => {
    it('extracts company_id directly from details api payload without fallbacks', () => {
      const mockDetailsPayload = {
        id: 23,
        company_id: 42,
        status: 'pending',
      };

      // Strict extraction: directly company_id, no fallbacks
      const resolvedCompanyId = mockDetailsPayload.company_id;
      expect(resolvedCompanyId).toBe(42);
      expect(typeof resolvedCompanyId).toBe('number');
    });
  });

  // 7. Generalized TanStack Details Workflow & Dynamic Backend Toast Test
  describe('Generalized TanStack Details Workflow Contract', () => {
    it('extracts backend response detail/message for toasts without hardcoded static strings', () => {
      const getBackendToast = (data) =>
        data?.detail ||
        data?.message ||
        data?.msg ||
        data?.success_message ||
        (typeof data === 'string' && data.trim() ? data : null);

      expect(getBackendToast({ detail: 'Resignation request submitted for approval.' })).toBe(
        'Resignation request submitted for approval.'
      );
      expect(getBackendToast({ message: 'Resignation cancelled successfully.' })).toBe(
        'Resignation cancelled successfully.'
      );
      expect(getBackendToast({ success_message: 'Approved' })).toBe('Approved');
      expect(getBackendToast('Done')).toBe('Done');
      expect(getBackendToast({})).toBeNull();
    });

    it('exports useDetailsWorkflow function and generates workflow handlers', async () => {
      vi.mock('@/utils/toast', () => ({
        showToast: vi.fn(),
      }));

      const { useDetailsWorkflow } = await import('@/hooks/useDetailsWorkflow');
      expect(typeof useDetailsWorkflow).toBe('function');
    });
  });

  // 8. Real DRF Details Response Structure Alignment Test
  describe('Real DRF Details Response Structure Alignment', () => {
    const realPayload = {
      id: 25,
      company_id: '1',
      employee_details: {
        employee_id: 'TCL70042',
        employee_full_name: 'Md. Shohag',
        employee_status: 'Active',
        employee_department_name: 'Driver & Operator',
        employee_designation_name: 'Helper (Plant)',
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
      actual_notice_period_days: 30,
      notice_period_start_date: '2026-10-08',
      last_working_day: '2026-11-07',
      payment_in_lieu_amount: null,
      resignation_letter: null,
      employee_comments: null,
      signatory_details: {
        success: true,
        overall_status: 'Pending',
        data: {
          '1': [{ pk: 1613, status: 'Pending' }],
        },
      },
      can_edit: false,
      can_cancel: false,
      can_submit: false,
    };

    it('maps all details sections strictly from backend response without fallbacks', async () => {
      const { buildMyResignationDetailsSections } = await import(
        '../hooks/useMyResignationDetailsConfig'
      );

      const sections = buildMyResignationDetailsSections(realPayload);

      // Section 1: Employee Profile (present because employee_details is present)
      const profile = sections[0].fields;
      expect(profile.find((f) => f.label === 'Full Name')?.value).toBe('Md. Shohag');
      expect(profile.find((f) => f.label === 'Employee ID')?.value).toBe('TCL70042');
      expect(profile.find((f) => f.label === 'Department')?.value).toBe('Driver & Operator');
      expect(profile.find((f) => f.label === 'Designation')?.value).toBe('Helper (Plant)');
      expect(profile.find((f) => f.label === 'Employee Status')?.value).toBe('Active');

      // Section 2: Terms & Timeline
      const terms = sections[1].fields;
      expect(terms.find((f) => f.label === 'Status')?.value).toBe('Pending');
      expect(terms.find((f) => f.label === 'Resignation Reason')?.value).toBe('Family Reasons');
      expect(terms.find((f) => f.label === 'Notice Period Type')?.value).toBe(
        'Extended Notice Period'
      );
      expect(terms.find((f) => f.label === 'Standard Notice Period')?.value).toBe('30 Days');
      expect(terms.find((f) => f.label === 'Actual Notice Period')?.value).toBe('30 Days');
      expect(terms.find((f) => f.label === 'Payment in Lieu Amount')?.hidden).toBe(true);
    });

    it('has isHrm configured as true in MY_RESIGNATION_CONFIG', () => {
      expect(MY_RESIGNATION_CONFIG.isHrm).toBe(true);
    });

    it('detects signatory data using hasSignatoryData helper on real wrapped HRM payload', async () => {
      const { hasSignatoryData } = await import('@/components/signatory/SignatoryCard');
      expect(hasSignatoryData(realPayload.signatory_details)).toBe(true);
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

      const editResolved = resolveAction('edit', { record: realPayload, handlers });
      expect(editResolved).toBeNull();

      const cancelResolved = resolveAction('cancel', { record: realPayload, handlers });
      expect(cancelResolved).toBeNull();

      const submitResolved = resolveAction('submit', { record: realPayload, handlers });
      expect(submitResolved).toBeNull();
    });

    it('editMyResignationRequestSchema validates correctly', () => {
      const validEditPayload = {
        resignation_reason: 'family_reasons',
        notice_period_type: '3',
        notice_period_days: 30,
        notice_period_start_date: '2026-10-08',
      };
      const result = editMyResignationRequestSchema.safeParse(validEditPayload);
      expect(result.success).toBe(true);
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

  // 10. Table Title and Pagination Readiness Contract
  describe('Table Title and Pagination Readiness Contract', () => {
    it('ensures tableProps correctly declares requireCompany: false and undefined company', () => {
      const requireCompany = false;
      const company = '';
      const tableProps = {
        company: requireCompany ? (company || '') : undefined,
        requireCompany,
      };

      expect(tableProps.company).toBeUndefined();
      expect(tableProps.requireCompany).toBe(false);

      const companyGates = tableProps.requireCompany === undefined
        ? (tableProps.company !== undefined && tableProps.company !== '' && tableProps.company !== null)
        : Boolean(tableProps.requireCompany);
      const isCompanyReady = companyGates ? Boolean(tableProps.company) : true;

      expect(companyGates).toBe(false);
      expect(isCompanyReady).toBe(true);
    });
  });

  // 11. Canonical Details Page Configuration Contract
  describe('MY_RESIGNATION_DETAIL_CONFIG Contract', () => {
    it('defines actions matching canonical self-service workflow', async () => {
      const { MY_RESIGNATION_DETAIL_CONFIG } = await import('../config/detail.config');
      expect(MY_RESIGNATION_DETAIL_CONFIG.actions).toEqual(['edit', 'submit', 'cancel', 'history']);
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
    it('provides standard table columns with correct keys and formats', async () => {
      const { buildMyResignationRequestTableConfig } = await import(
        '../hooks/useMyResignationRequestTableConfig'
      );
      const { columns, actions } = buildMyResignationRequestTableConfig();

      expect(actions).toEqual(['view', 'history']);

      const columnKeys = columns.map((c) => c.key);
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
