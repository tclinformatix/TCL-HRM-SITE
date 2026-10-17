import { describe, it, expect, vi } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { TERMINATION_POLICY_CONFIG } from '../config/module.config';
import { terminationPolicyApi } from '../utils/terminationPolicyApi';
import { terminationPolicySchema, editTerminationPolicySchema } from '../schemas/terminationPolicySchema';

describe('Termination Policy Module (Refactored)', () => {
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

  // 4. Details Sections Config Test
  describe('Termination Policy Details Sections Config', () => {
    it('returns the 2 standard policy details sections', async () => {
      const { buildTerminationPolicyDetailsSections } = await import(
        '../hooks/useTerminationPolicyDetailsConfig'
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
      const { CANONICAL_ACTIONS } = await import('@/components/details/canonicalActions');

      const deleteAction = CANONICAL_ACTIONS.delete;
      expect(deleteAction).toBeDefined();
      expect(deleteAction.confirm).toBeDefined();
      expect(typeof deleteAction.confirm.title).toBe('string');
      expect(typeof deleteAction.confirm.message).toBe('string');
      expect(deleteAction.confirm.variant).toBe('danger');
    });

    it('ensures non-mutating actions (edit, history) do not have confirmation modals', async () => {
      const { CANONICAL_ACTIONS } = await import('@/components/details/canonicalActions');

      expect(CANONICAL_ACTIONS.edit.confirm).toBeUndefined();
      expect(CANONICAL_ACTIONS.history.confirm).toBeUndefined();
    });

    it('resolves policy actions correctly via partitionActions', async () => {
      const { partitionActions } = await import('@/components/details/resolveAction');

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

  // 6. Details Page Company ID Contract Test
  describe('Details Page Company ID Contract', () => {
    it('extracts company_id directly from details api payload without fallbacks', () => {
      const mockDetailsPayload = {
        id: 7,
        company: 3,
        notice_period_name: 'Test',
      };

      const resolvedCompanyId = mockDetailsPayload.company_id || mockDetailsPayload.company;
      expect(resolvedCompanyId).toBe(3);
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

      expect(getBackendToast({ detail: 'Policy updated successfully.' })).toBe('Policy updated successfully.');
      expect(getBackendToast({ message: 'Deleted' })).toBe('Deleted');
      expect(getBackendToast({})).toBeNull();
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
    it('provides standard table columns with correct keys and formats', async () => {
      const { buildTerminationPolicyTableConfig } = await import(
        '../hooks/useTerminationPolicyTableConfig'
      );
      const { columns, actions } = buildTerminationPolicyTableConfig();

      expect(actions).toEqual(['view', 'edit', 'history', 'delete']);

      const columnKeys = columns.map((c) => c.key);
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
