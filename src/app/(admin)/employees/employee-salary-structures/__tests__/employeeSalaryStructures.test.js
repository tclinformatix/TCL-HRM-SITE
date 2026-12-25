import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { EMPLOYEE_SALARY_STRUCTURES_CONFIG } from '../config/module.config';
import {
  buildSalaryStructureDetailsSections,
  EMPLOYEE_SALARY_STRUCTURE_DETAIL_CONFIG,
} from '../config/detail.config';
import { employeeSalaryStructureApi } from '../utils/employeeSalaryStructureApi';
import {
  createEmployeeSalaryStructureSchema,
  editEmployeeSalaryStructureSchema,
  buildEmployeeSalaryStructurePayload,
} from '../schemas/employeeSalaryStructureSchema';

describe('Employee Salary Structures Module (Refactored Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(EMPLOYEE_SALARY_STRUCTURES_CONFIG);

  describe('Module Configuration Spec', () => {
    it('declares filterKeys and scoped RBAC permissions', () => {
      expect(EMPLOYEE_SALARY_STRUCTURES_CONFIG.filterKeys).toEqual([
        'employee',
        'salary_structure_id',
        'is_active',
      ]);
      expect(EMPLOYEE_SALARY_STRUCTURES_CONFIG.listPermissions).toEqual(
        expect.arrayContaining(['view', 'create', 'audit-view', 'audit-view-model'])
      );
      expect(EMPLOYEE_SALARY_STRUCTURES_CONFIG.detailsPermissions).toEqual(
        expect.arrayContaining(['view', 'update', 'delete', 'audit-view'])
      );
    });
  });

  testCrudApi(employeeSalaryStructureApi, {
    basePath: EMPLOYEE_SALARY_STRUCTURES_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  describe('API Contract Details', () => {
    it('targets fetch-all and details endpoints', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ results: [] });
      await employeeSalaryStructureApi.get({ company_id: '1', page: 1 });
      expect(getSpy).toHaveBeenCalledWith(
        `${EMPLOYEE_SALARY_STRUCTURES_CONFIG.apiBasePath}/fetch-all/`,
        { params: expect.objectContaining({ company_id: '1', page: 1, page_size: 20 }) }
      );

      await employeeSalaryStructureApi.getById(45, { company_id: '1' });
      expect(getSpy).toHaveBeenCalledWith(
        `${EMPLOYEE_SALARY_STRUCTURES_CONFIG.apiBasePath}/45/details/`,
        { params: { company_id: '1' } }
      );
    });
  });

  testZodSchema(createEmployeeSalaryStructureSchema, {
    validPayload: {
      company: '1',
      employee: 'EMP-001',
      salary_structure: '12',
      custom_base_salary: '55000',
      effective_from: '2026-01-01',
      effective_to: '2026-12-31',
      is_active: true,
      remarks: 'Annual grade assignment',
    },
    invalidCases: [
      {
        description: 'missing employee',
        payload: {
          company: '1',
          salary_structure: '12',
          effective_from: '2026-01-01',
        },
        expectedPath: 'employee',
      },
      {
        description: 'effective_to before effective_from',
        payload: {
          company: '1',
          employee: 'EMP-001',
          salary_structure: '12',
          effective_from: '2026-06-01',
          effective_to: '2026-01-01',
        },
        expectedPath: 'effective_to',
        expectedError: 'on or after',
      },
      {
        description: 'negative custom base salary',
        payload: {
          company: '1',
          employee: 'EMP-001',
          salary_structure: '12',
          effective_from: '2026-01-01',
          custom_base_salary: '-100',
        },
        expectedPath: 'custom_base_salary',
      },
    ],
  });

  testZodSchema(editEmployeeSalaryStructureSchema, {
    validPayload: {
      salary_structure: '12',
      effective_from: '2026-01-01',
      is_active: false,
    },
  });

  describe('Payload & Detail Sections', () => {
    it('builds create and edit payloads cleanly', () => {
      const createPayload = buildEmployeeSalaryStructurePayload({
        company: '1',
        employee: 'EMP-001',
        salary_structure: '12',
        custom_base_salary: 60000,
        custom_hourly_rate: undefined,
        effective_from: '2026-01-01',
        effective_to: '',
        is_active: true,
        remarks: '  Initial  ',
      });
      expect(createPayload).toEqual({
        employee: 'EMP-001',
        salary_structure: 12,
        effective_from: '2026-01-01',
        effective_to: null,
        custom_base_salary: '60000',
        custom_hourly_rate: null,
        is_active: true,
        remarks: 'Initial',
      });

      const editPayload = buildEmployeeSalaryStructurePayload(
        {
          employee: 'EMP-001',
          salary_structure: '12',
          effective_from: '2026-01-01',
          is_active: true,
        },
        { isEdit: true }
      );
      expect(editPayload).not.toHaveProperty('employee');
    });

    it('builds details sections with expected guide anchors', () => {
      const sections = buildSalaryStructureDetailsSections({
        employee_full_name: 'Jane Doe',
        employee_code: 'EMP-001',
        structure_name: 'Standard Grade A',
        is_active: true,
        salary_breakdown: {
          monthly_salary: 50000,
          totals: { gross_salary: 60000, total_allowances: 10000, total_deductions: 2000, net_salary: 58000 },
          allowances: [{ allowance_name: 'Housing', amount: 10000 }],
          deductions: [{ deduction_name: 'Tax', amount: 2000 }],
        },
      });
      expect(sections.map((s) => s.guideAnchor)).toEqual([
        'employee-salary-structures/detail.employee_profile',
        'employee-salary-structures/detail.structure_assignment_specifications',
        'employee-salary-structures/detail.salary_breakdown_financial_components',
        'employee-salary-structures/detail.remarks_audit_information',
      ]);
      expect(EMPLOYEE_SALARY_STRUCTURE_DETAIL_CONFIG.title({ employee_full_name: 'Jane', structure_name: 'Grade A' })).toBe('Jane - Grade A');
    });
  });
});
