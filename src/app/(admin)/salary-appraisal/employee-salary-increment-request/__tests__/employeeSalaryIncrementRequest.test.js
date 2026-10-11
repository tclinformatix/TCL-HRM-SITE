import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG } from '../config/module.config';
import { employeeSalaryIncrementRequestApi } from '../utils/employeeSalaryIncrementRequestApi';
import {
  salaryIncrementRequestSchema,
  editSalaryIncrementRequestSchema,
} from '../schemas/salaryIncrementRequestSchema';
import { buildEmployeeSalaryIncrementRequestDetailsSections } from '../hooks/useEmployeeSalaryIncrementRequestDetailsConfig';

describe('Employee Salary Increment Request Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Module Config Contract Test
  testModuleConfig(EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG);

  // 2. Generalized API Contract Test
  testCrudApi(employeeSalaryIncrementRequestApi, {
    basePath: EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  // 3. Generalized Zod Schema Validation Test
  testZodSchema(salaryIncrementRequestSchema, {
    validPayload: {
      increment_percentage: '12.50',
      final_designation: 3,
      final_salary_structure: 2,
      final_working_location: 1,
      final_department: 4,
      effective_from: '2026-12-01',
      remarks: 'Excellent annual KPI scores.',
    },
    invalidCases: [
      {
        description: 'missing increment percentage',
        payload: {
          increment_percentage: '',
          final_designation: 3,
          final_salary_structure: 2,
          final_working_location: 1,
          final_department: 4,
          effective_from: '2026-12-01',
        },
        expectedPath: 'increment_percentage',
        expectedError: 'required',
      },
      {
        description: 'negative increment percentage',
        payload: {
          increment_percentage: -5,
          final_designation: 3,
          final_salary_structure: 2,
          final_working_location: 1,
          final_department: 4,
          effective_from: '2026-12-01',
        },
        expectedPath: 'increment_percentage',
        expectedError: 'greater than 0%',
      },
      {
        description: 'increment percentage exceeding 500%',
        payload: {
          increment_percentage: 550,
          final_designation: 3,
          final_salary_structure: 2,
          final_working_location: 1,
          final_department: 4,
          effective_from: '2026-12-01',
        },
        expectedPath: 'increment_percentage',
        expectedError: 'cannot exceed 500%',
      },
      {
        description: 'missing proposed designation',
        payload: {
          increment_percentage: '10.0',
          final_designation: '',
          final_salary_structure: 2,
          final_working_location: 1,
          final_department: 4,
          effective_from: '2026-12-01',
        },
        expectedPath: 'final_designation',
        expectedError: 'required',
      },
      {
        description: 'missing effective date',
        payload: {
          increment_percentage: '10.0',
          final_designation: 3,
          final_salary_structure: 2,
          final_working_location: 1,
          final_department: 4,
          effective_from: '',
        },
        expectedPath: 'effective_from',
        expectedError: 'required',
      },
    ],
  });

  // 4. Edit Schema Verification
  describe('editSalaryIncrementRequestSchema', () => {
    it('accepts payload with optional final_amount and effective_to', () => {
      const res = editSalaryIncrementRequestSchema.safeParse({
        increment_percentage: '15.00',
        final_amount: '57500',
        final_designation: 5,
        final_salary_structure: 2,
        final_working_location: 1,
        final_department: 4,
        effective_from: '2026-12-01',
        effective_to: '2027-11-30',
        remarks: 'Mid-year promotion increment',
      });
      expect(res.success).toBe(true);
    });
  });

  // 5. Custom API Methods Verification
  describe('Custom API Workflow Methods', () => {
    it('calls getCurrentSalary endpoint', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ base_salary: 50000 });
      const res = await employeeSalaryIncrementRequestApi.getCurrentSalary();
      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/salary-appraisal/current-salary/'
      );
      expect(res.base_salary).toBe(50000);
    });

    it('calls submit endpoint with POST and request id', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({ success: true });
      await employeeSalaryIncrementRequestApi.submit(12);
      expect(postSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/salary-appraisal/12/submit/'
      );
    });

    it('calls cancel endpoint with PATCH and optional payload', async () => {
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValueOnce({ success: true });
      await employeeSalaryIncrementRequestApi.cancel(12, { reason: 'Requested in error' });
      expect(patchSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/salary-appraisal/12/cancel/',
        { reason: 'Requested in error' }
      );
    });

    it('calls getUtils with resolved company and dropdown flags', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ designations: [] });
      await employeeSalaryIncrementRequestApi.getUtils({
        companyId: 5,
        designation: 'true',
      });
      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/salary-appraisal/utils/',
        {
          params: {
            company_id: 5,
            designation: 'true',
          },
        }
      );
    });

    it('calls getHistory with id or fallback to model-history', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ results: [] });
      await employeeSalaryIncrementRequestApi.getHistory(7);
      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/salary-appraisal/7/history/'
      );

      await employeeSalaryIncrementRequestApi.getHistory();
      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/salary-appraisal/model-history/'
      );
    });
  });

  // 6. Details Section Builder Verification
  describe('Details Section Builder', () => {
    it('correctly builds employee, status, and financial details sections', () => {
      const sections = buildEmployeeSalaryIncrementRequestDetailsSections({
        id: 10,
        current_salary: '50000.00',
        increment_percentage: '10.00',
        final_increment: '5000.00',
        final_salary: '55000.00',
        effective_from: '2026-11-01',
        status: 'pending',
        status_display: 'Pending HR Review',
        employee_details: {
          employee_full_name: 'Jane Doe',
          employee_id: 'EMP100',
          employee_designation_name: 'Software Engineer',
          employee_department_name: 'Engineering',
        },
      });

      expect(sections).toHaveLength(3);
      const [employeeSec, statusSec, financialSec] = sections;

      expect(employeeSec.title).toBe('Employee Overview');
      expect(employeeSec.fields.find((f) => f.label === 'Employee Name')?.value).toBe('Jane Doe');

      expect(statusSec.title).toBe('Request Information & Status');
      expect(statusSec.fields.find((f) => f.label === 'Status')?.value).toBe('Pending HR Review');

      expect(financialSec.title).toBe('Increment & Financial Details');
      expect(financialSec.fields.find((f) => f.label === 'Current Base Salary')?.value).toContain('50,000');
      expect(financialSec.fields.find((f) => f.label === 'Increment Percentage')?.value).toBe('+10.00%');
    });
  });
});
