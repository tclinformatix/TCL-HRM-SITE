import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { EMPLOYEE_BENEFITS_CONFIG } from '../config/module.config';
import {
  buildEmployeeBenefitDetailsSections,
  EMPLOYEE_BENEFIT_DETAIL_CONFIG,
} from '../config/detail.config';
import {
  employeeBenefitApi,
  employeeBenefitBulkApi,
  employeeAllowanceApi,
} from '../utils/employeeBenefitApi';
import {
  createEmployeeBenefitSchema,
  editEmployeeBenefitSchema,
  buildEmployeeBenefitPayload,
} from '../schemas/employeeBenefitSchema';

describe('Employee Benefits Module (Refactored Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(EMPLOYEE_BENEFITS_CONFIG);

  describe('Module Configuration Spec', () => {
    it('declares filterKeys and bulk upload permissions', () => {
      expect(EMPLOYEE_BENEFITS_CONFIG.filterKeys).toEqual(['allowance_type', 'is_active']);
      expect(EMPLOYEE_BENEFITS_CONFIG.listPermissions).toEqual(
        expect.arrayContaining([
          'view',
          'create',
          'bulk-upload-excel',
          'bulk-upload-csv',
          'bulk-upload-json',
        ])
      );
      expect(EMPLOYEE_BENEFITS_CONFIG.detailsPermissions).toEqual(
        expect.arrayContaining(['view', 'update', 'delete', 'audit-view'])
      );
    });
  });

  testCrudApi(employeeBenefitApi, {
    basePath: EMPLOYEE_BENEFITS_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  describe('Bulk Endpoints & Aliases', () => {
    it('exposes bulk upload API and bulkCreate POST endpoint', async () => {
      expect(employeeAllowanceApi).toBe(employeeBenefitApi);
      expect(employeeBenefitApi.bulk).toBe(employeeBenefitBulkApi);
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ created_count: 2 });

      const payload = {
        allowances: [
          { employee: 'EMP-1', allowance_type: 3, effective_from: '2026-01-01', amount: 2500 },
        ],
      };
      await employeeBenefitApi.bulkCreate(payload);
      expect(postSpy).toHaveBeenCalledWith(
        `${EMPLOYEE_BENEFITS_CONFIG.apiBasePath}/bulk-create/`,
        payload
      );
    });
  });

  testZodSchema(createEmployeeBenefitSchema, {
    validPayload: {
      employee: 'EMP-001',
      allowance_type: '3',
      amount: '5000',
      effective_from: '2026-01-01',
      effective_to: '2026-12-31',
      is_active: true,
      remarks: 'Housing support',
    },
    invalidCases: [
      {
        description: 'missing employee',
        payload: { allowance_type: '3', amount: '5000', effective_from: '2026-01-01' },
        expectedPath: 'employee',
      },
      {
        description: 'zero amount',
        payload: {
          employee: 'EMP-001',
          allowance_type: '3',
          amount: '0',
          effective_from: '2026-01-01',
        },
        expectedPath: 'amount',
      },
      {
        description: 'effective_to earlier than effective_from',
        payload: {
          employee: 'EMP-001',
          allowance_type: '3',
          amount: '1000',
          effective_from: '2026-05-01',
          effective_to: '2026-01-01',
        },
        expectedPath: 'effective_to',
      },
    ],
  });

  testZodSchema(editEmployeeBenefitSchema, {
    validPayload: {
      allowance_type: '3',
      amount: 4500,
      effective_from: '2026-01-01',
      is_active: true,
    },
  });

  describe('Payload & Detail Sections', () => {
    it('builds create and edit payloads cleanly', () => {
      const createPayload = buildEmployeeBenefitPayload({
        employee: 'EMP-001',
        allowance_type: '3',
        amount: '5000',
        effective_from: '2026-01-01',
        effective_to: '',
        is_active: true,
        remarks: '  Note  ',
      });
      expect(createPayload).toEqual({
        employee: 'EMP-001',
        allowance_type: 3,
        amount: 5000,
        effective_from: '2026-01-01',
        effective_to: null,
        is_active: true,
        remarks: 'Note',
      });

      const editPayload = buildEmployeeBenefitPayload(
        {
          employee: 'EMP-001',
          allowance_type: '3',
          amount: '5500',
          effective_from: '2026-01-01',
          is_active: false,
        },
        { isEdit: true }
      );
      expect(editPayload).not.toHaveProperty('employee');
      expect(editPayload.amount).toBe(5500);
    });

    it('builds details sections with expected guide anchors', () => {
      const sections = buildEmployeeBenefitDetailsSections({
        employee: 'EMP-001',
        amount: 5000,
        is_active: true,
        allowance_type_details: { allowance_name: 'Transport', allowance_code: 'TRN' },
      });
      expect(sections.map((s) => s.guideAnchor)).toEqual([
        'employee-allowances/detail.employee_profile',
        'employee-allowances/detail.benefit_specifications',
        'employee-allowances/detail.validity_timeline',
      ]);
      expect(
        EMPLOYEE_BENEFIT_DETAIL_CONFIG.title({
          employee_full_name: 'Jane Doe',
          allowance_name: 'Transport',
        })
      ).toBe('Jane Doe - Transport');
    });
  });
});
