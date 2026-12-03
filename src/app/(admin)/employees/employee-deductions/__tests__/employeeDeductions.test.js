import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { EMPLOYEE_DEDUCTIONS_CONFIG } from '../config/module.config';
import {
  buildEmployeeDeductionDetailsSections,
  EMPLOYEE_DEDUCTION_DETAIL_CONFIG,
} from '../config/detail.config';
import {
  employeeDeductionApi,
  employeeDeductionBulkApi,
} from '../utils/employeeDeductionApi';
import {
  createEmployeeDeductionSchema,
  editEmployeeDeductionSchema,
  buildEmployeeDeductionPayload,
} from '../schemas/employeeDeductionSchema';

describe('Employee Deductions Module (Refactored Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(EMPLOYEE_DEDUCTIONS_CONFIG);

  describe('Module Configuration Spec', () => {
    it('declares filterKeys and bulk upload permissions', () => {
      expect(EMPLOYEE_DEDUCTIONS_CONFIG.filterKeys).toEqual(['deduction_type', 'is_active']);
      expect(EMPLOYEE_DEDUCTIONS_CONFIG.listPermissions).toEqual(
        expect.arrayContaining([
          'view',
          'create',
          'bulk-upload-excel',
          'bulk-upload-csv',
          'bulk-upload-json',
        ])
      );
      expect(EMPLOYEE_DEDUCTIONS_CONFIG.detailsPermissions).toEqual(
        expect.arrayContaining(['view', 'update', 'delete', 'audit-view'])
      );
    });
  });

  testCrudApi(employeeDeductionApi, {
    basePath: EMPLOYEE_DEDUCTIONS_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  describe('Bulk Endpoints', () => {
    it('exposes bulk upload API and bulkCreate POST endpoint', async () => {
      expect(employeeDeductionApi.bulk).toBe(employeeDeductionBulkApi);
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ created_count: 1 });

      const payload = {
        deductions: [
          { employee: 'EMP-1', deduction_type: 5, effective_from: '2026-01-01', amount: 1500 },
        ],
      };
      await employeeDeductionApi.bulkCreate(payload);
      expect(postSpy).toHaveBeenCalledWith(
        `${EMPLOYEE_DEDUCTIONS_CONFIG.apiBasePath}/bulk-create/`,
        payload
      );
    });
  });

  testZodSchema(createEmployeeDeductionSchema, {
    validPayload: {
      employee: 'EMP-001',
      deduction_type: '5',
      amount: '1500',
      effective_from: '2026-01-01',
      effective_to: '2026-12-31',
      is_active: true,
      remarks: 'Provident fund',
    },
    invalidCases: [
      {
        description: 'missing employee',
        payload: { deduction_type: '5', amount: '1500', effective_from: '2026-01-01' },
        expectedPath: 'employee',
      },
      {
        description: 'zero amount',
        payload: {
          employee: 'EMP-001',
          deduction_type: '5',
          amount: '0',
          effective_from: '2026-01-01',
        },
        expectedPath: 'amount',
      },
      {
        description: 'effective_to earlier than effective_from',
        payload: {
          employee: 'EMP-001',
          deduction_type: '5',
          amount: '1000',
          effective_from: '2026-05-01',
          effective_to: '2026-01-01',
        },
        expectedPath: 'effective_to',
      },
    ],
  });

  testZodSchema(editEmployeeDeductionSchema, {
    validPayload: {
      deduction_type: '5',
      amount: 1200,
      effective_from: '2026-01-01',
      is_active: true,
    },
  });

  describe('Payload & Detail Sections', () => {
    it('builds create and edit payloads cleanly', () => {
      const createPayload = buildEmployeeDeductionPayload({
        employee: 'EMP-001',
        deduction_type: '5',
        amount: '1500',
        effective_from: '2026-01-01',
        effective_to: '',
        is_active: true,
        remarks: '  PF  ',
      });
      expect(createPayload).toEqual({
        employee: 'EMP-001',
        deduction_type: 5,
        amount: 1500,
        effective_from: '2026-01-01',
        effective_to: null,
        is_active: true,
        remarks: 'PF',
      });

      const editPayload = buildEmployeeDeductionPayload(
        {
          deduction_type: '5',
          amount: '1800',
          effective_from: '2026-01-01',
          is_active: true,
        },
        {
          isEdit: true,
          includeEmployeeOnEdit: true,
          record: { employee: 'EMP-001' },
        }
      );
      expect(editPayload.employee).toBe('EMP-001');
      expect(editPayload.amount).toBe(1800);
    });

    it('builds details sections with expected guide anchors', () => {
      const sections = buildEmployeeDeductionDetailsSections({
        employee: 'EMP-001',
        amount: 1500,
        is_active: true,
        deduction_type_details: {
          deduction_name: 'PF',
          deduction_code: 'PF01',
          category: 'STATUTORY',
        },
      });
      expect(sections.map((s) => s.guideAnchor)).toEqual([
        'employee-deductions/detail.employee_profile',
        'employee-deductions/detail.deduction_specifications',
        'employee-deductions/detail.validity_timeline',
      ]);
      expect(
        EMPLOYEE_DEDUCTION_DETAIL_CONFIG.title({
          employee_full_name: 'Jane Doe',
          deduction_name: 'PF',
        })
      ).toBe('Jane Doe - PF');
    });
  });
});
