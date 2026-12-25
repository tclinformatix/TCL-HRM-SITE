import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { EMPLOYEE_HIERARCHY_CONFIG } from '../config/module.config';
import { hierarchyApi } from '../utils/hierarchyApi';
import {
  hierarchyLineSchema,
  bulkAssignSchema,
  reassignManagerSchema,
  buildHierarchyLinePayload,
  buildBulkAssignPayload,
  buildReassignManagerPayload,
} from '../schemas/hierarchySchema';

describe('Employee Hierarchy Module (Refactored Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(EMPLOYEE_HIERARCHY_CONFIG);

  describe('Module Configuration Spec', () => {
    it('declares filterKeys, createLabel, and analysis permission', () => {
      expect(EMPLOYEE_HIERARCHY_CONFIG.filterKeys).toEqual([
        'location',
        'department',
        'designation_id',
        'employee',
      ]);
      expect(EMPLOYEE_HIERARCHY_CONFIG.createLabel).toBe('Add Reporting Line');
      expect(EMPLOYEE_HIERARCHY_CONFIG.hasDetailsPage).toBe(false);
      expect(EMPLOYEE_HIERARCHY_CONFIG.listPermissions).toEqual(
        expect.arrayContaining(['view', 'create', 'analysis', 'audit-view-model'])
      );
    });
  });

  testCrudApi(hierarchyApi, {
    basePath: EMPLOYEE_HIERARCHY_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  describe('Hierarchy Custom API Endpoints & Error Normalization', () => {
    const base = EMPLOYEE_HIERARCHY_CONFIG.apiBasePath;

    it('targets graph, analytics, integrity, and employee endpoints', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({});

      await hierarchyApi.getByEmployee({ company_id: '1', employee_id: 'EMP-1' });
      expect(getSpy).toHaveBeenCalledWith(`${base}/fetch-by-employee/`, {
        params: { company_id: '1', employee_id: 'EMP-1' },
      });

      await hierarchyApi.getGraph({ company_id: '1', direction: 'both' });
      expect(getSpy).toHaveBeenCalledWith(`${base}/graph/`, {
        params: { company_id: '1', direction: 'both' },
      });

      await hierarchyApi.getAnalytics({ company_id: '1' });
      expect(getSpy).toHaveBeenCalledWith(`${base}/analytics/`, {
        params: { company_id: '1' },
      });

      await hierarchyApi.getIntegrity({ company_id: '1', issue_page_size: 20 });
      expect(getSpy).toHaveBeenCalledWith(`${base}/integrity/`, {
        params: { company_id: '1', issue_page_size: 20 },
      });
    });

    it('targets deactivate, bulkAssign, and reassignManager POST endpoints', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ success: 'ok' });

      await hierarchyApi.deactivate(15);
      expect(postSpy).toHaveBeenCalledWith(`${base}/15/deactivate/`, {});

      const assignments = [
        { employee_id: 'EMP-2', manager_id: 'EMP-1', hierarchy_level: 1, is_primary: true },
      ];
      await hierarchyApi.bulkAssign(assignments);
      expect(postSpy).toHaveBeenCalledWith(`${base}/bulk-assign/`, { assignments });

      const reassignPayload = { from_manager_id: 'EMP-1', to_manager_id: 'EMP-3' };
      await hierarchyApi.reassignManager(reassignPayload);
      expect(postSpy).toHaveBeenCalledWith(`${base}/reassign-manager/`, reassignPayload);
    });

    it('unwraps serialized DRF non_field_errors strings cleanly', async () => {
      vi.spyOn(http, 'post').mockRejectedValueOnce(
        new Error("[ErrorDetail(string='Circular reporting chain detected.', code='invalid')] non_field_errors: string='Circular reporting chain detected.'")
      );
      await expect(hierarchyApi.create({ employee: 'E1' })).rejects.toThrow(
        'Circular reporting chain detected.'
      );

      vi.spyOn(http, 'post').mockRejectedValueOnce(
        new Error('non_field_errors: Duplicate level for employee.')
      );
      await expect(hierarchyApi.create({ employee: 'E1' })).rejects.toThrow(
        'Duplicate level for employee.'
      );
    });
  });

  testZodSchema(hierarchyLineSchema, {
    validPayload: {
      employee: 'EMP-002',
      manager: 'EMP-001',
      hierarchy_level: 1,
      effective_from: '2026-01-01',
      is_primary: true,
      is_active: true,
    },
    invalidCases: [
      {
        description: 'missing employee',
        payload: { manager: 'EMP-001', hierarchy_level: 1 },
        expectedPath: 'employee',
      },
      {
        description: 'employee reporting to themselves',
        payload: { employee: 'EMP-001', manager: 'EMP-001', hierarchy_level: 1 },
        expectedPath: 'manager',
        expectedError: 'cannot report to themselves',
      },
      {
        description: 'hierarchy_level below 1',
        payload: { employee: 'EMP-002', hierarchy_level: 0 },
        expectedPath: 'hierarchy_level',
      },
    ],
  });

  testZodSchema(bulkAssignSchema, {
    validPayload: {
      manager: 'EMP-001',
      hierarchy_level: 1,
      is_primary: true,
      employees: [{ value: 'EMP-002', label: 'Alice (EMP-002)' }],
    },
    invalidCases: [
      {
        description: 'no employees selected',
        payload: { manager: 'EMP-001', hierarchy_level: 1, employees: [] },
        expectedPath: 'employees',
      },
      {
        description: 'manager included in selected employees',
        payload: {
          manager: 'EMP-001',
          hierarchy_level: 1,
          employees: [{ value: 'EMP-001', label: 'Boss (EMP-001)' }],
        },
        expectedPath: 'employees',
        expectedError: "can't report to themselves",
      },
    ],
  });

  testZodSchema(reassignManagerSchema, {
    validPayload: {
      from_manager: 'EMP-001',
      to_manager: 'EMP-002',
      leave_unassigned: false,
    },
    invalidCases: [
      {
        description: 'missing current manager',
        payload: { from_manager: '', to_manager: 'EMP-002', leave_unassigned: false },
        expectedPath: 'from_manager',
      },
      {
        description: 'missing new manager when not leaving unassigned',
        payload: { from_manager: 'EMP-001', to_manager: '', leave_unassigned: false },
        expectedPath: 'to_manager',
      },
      {
        description: 'same current and new manager',
        payload: { from_manager: 'EMP-001', to_manager: 'EMP-001', leave_unassigned: false },
        expectedPath: 'to_manager',
        expectedError: 'someone else',
      },
    ],
  });

  describe('Payload Builders', () => {
    it('builds hierarchy line, bulk assign, and reassign payloads cleanly', () => {
      expect(
        buildHierarchyLinePayload({
          employee: 'EMP-2',
          manager: '',
          hierarchy_level: '2',
          effective_from: '',
          is_primary: false,
          is_active: true,
        })
      ).toEqual({
        employee: 'EMP-2',
        manager: null,
        hierarchy_level: 2,
        is_primary: false,
        is_active: true,
        effective_from: null,
      });

      expect(
        buildBulkAssignPayload({
          manager: 'EMP-1',
          hierarchy_level: 1,
          is_primary: true,
          employees: [{ value: 'EMP-2', label: 'Two' }],
        })
      ).toEqual([
        {
          employee_id: 'EMP-2',
          manager_id: 'EMP-1',
          hierarchy_level: 1,
          is_primary: true,
        },
      ]);

      expect(
        buildReassignManagerPayload({
          from_manager: 'EMP-1',
          to_manager: 'EMP-3',
          leave_unassigned: true,
        })
      ).toEqual({
        from_manager_id: 'EMP-1',
        to_manager_id: null,
      });
    });
  });
});
