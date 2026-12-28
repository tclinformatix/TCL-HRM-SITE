import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import {
  EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG,
} from '../config/module.config';
import {
  EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_DETAIL_CONFIG,
  buildSalaryIncrementDetailsSections,
} from '../config/detail.config';
import { salaryIncrementManagementApi } from '../utils/salaryIncrementManagementApi';
import { calculateIncrement } from '@/components/salary-appraisal/incrementCalculation';
import {
  createSalaryIncrementSchema,
  editSalaryIncrementSchema,
} from '../config/form.config';

describe('Employee Salary Increment Management Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Module Config Contract Test
  testModuleConfig(EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG);

  // 2. Generalized API Contract Test
  testCrudApi(salaryIncrementManagementApi, {
    basePath: EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  // 3. Generalized Zod Schema Validation Test
  testZodSchema(createSalaryIncrementSchema, {
    validPayload: {
      employee: 'EMP-001',
      final_amount: '65000',
      final_designation: 3,
      final_salary_structure: 2,
      final_working_location: 1,
      final_department: 4,
      effective_from: '2026-12-01',
      remarks: 'Management approved merit raise.',
    },
    invalidCases: [
      {
        description: 'missing employee',
        payload: {
          employee: '',
          final_amount: '65000',
          final_designation: 3,
          final_salary_structure: 2,
          final_working_location: 1,
          final_department: 4,
          effective_from: '2026-12-01',
        },
        expectedPath: 'employee',
        expectedError: 'required',
      },
      {
        description: 'missing final salary',
        payload: {
          employee: 'EMP-001',
          final_amount: '',
          final_designation: 3,
          final_salary_structure: 2,
          final_working_location: 1,
          final_department: 4,
          effective_from: '2026-12-01',
        },
        expectedPath: 'final_amount',
        expectedError: 'required',
      },
      {
        description: 'negative final salary',
        payload: {
          employee: 'EMP-001',
          final_amount: -5,
          final_designation: 3,
          final_salary_structure: 2,
          final_working_location: 1,
          final_department: 4,
          effective_from: '2026-12-01',
        },
        expectedPath: 'final_amount',
        expectedError: 'greater than 0',
      },
      {
        description: 'missing proposed designation',
        payload: {
          employee: 'EMP-001',
          final_amount: '65000',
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
          employee: 'EMP-001',
          final_amount: '65000',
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

  // 4. Edit Schema & Zod v4 Regression Verification
  describe('editSalaryIncrementSchema', () => {
    it('accepts payload without employee', () => {
      const res = editSalaryIncrementSchema.safeParse({
        final_amount: '65000',
        final_designation: 5,
        final_salary_structure: 2,
        final_working_location: 1,
        final_department: 4,
        effective_from: '2026-12-01',
        remarks: 'Executive appraisal updated',
      });
      expect(res.success).toBe(true);
    });

    it('rejects inverted effective date ranges and declares guideIds', () => {
      const res = editSalaryIncrementSchema.safeParse({
        final_amount: '65000',
        final_designation: 5,
        final_salary_structure: 2,
        final_working_location: 1,
        final_department: 4,
        effective_from: '2026-12-15',
        effective_to: '2026-12-01',
      });
      expect(res.success).toBe(false);
      expect(res.error.issues[0].path).toEqual(['effective_to']);
      expect(EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG.guideId).toBe(
        'employee-salary-increment-management'
      );
      expect(EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_DETAIL_CONFIG.guideId).toBe(
        'employee-salary-increment-management/detail'
      );
    });
  });

  describe('calculateIncrement', () => {
    it('works out the percentage from the final salary', () => {
      expect(calculateIncrement('50000.00', 55000)).toMatchObject({
        incrementAmount: 5000,
        percent: 10,
        isValid: true,
        error: '',
      });
    });

    it('keeps the entered salary when the percentage is rounded', () => {
      const res = calculateIncrement(75000, 80000);
      expect(res.percent).toBe(6.67);
      expect(res.finalSalary).toBe(80000);
    });

    it.each([
      ['equal to current', 50000, 50000, 'greater than the current'],
      ['below current', 50000, 40000, 'greater than the current'],
      ['above 500%', 50000, 350000, 'cannot exceed 500%'],
      ['without a current salary', 0, 50000, 'not available'],
    ])('rejects a final salary %s', (_, base, final, message) => {
      const res = calculateIncrement(base, final);
      expect(res.isValid).toBe(false);
      expect(res.error).toContain(message);
    });

    it('is not valid but shows no error while blank', () => {
      expect(calculateIncrement(50000, '')).toMatchObject({ isValid: false, error: '' });
    });
  });

  // 5. Custom API Workflow Methods Verification
  describe('Custom API Workflow Methods', () => {
    it('calls getCurrentSalary with query params', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ base_salary: 60000 });
      const res = await salaryIncrementManagementApi.getCurrentSalary({
        employee_id: 'EMP-001',
        company_id: '1',
      });
      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/salary-increment-management/current-salary/',
        { params: { employee_id: 'EMP-001', company_id: '1' } }
      );
      expect(res.base_salary).toBe(60000);
    });

    it('calls submit endpoint with POST and request id', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({ success: true });
      await salaryIncrementManagementApi.submit(15);
      expect(postSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/salary-increment-management/15/submit/'
      );
    });

    it('calls cancel endpoint with PATCH and reason', async () => {
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValueOnce({ success: true });
      await salaryIncrementManagementApi.cancel(15, { reason: 'Cancelled by HR Director' });
      expect(patchSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/salary-increment-management/15/cancel/',
        { reason: 'Cancelled by HR Director' }
      );
    });

    it('calls getUtils with company and static options', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ designations: [] });
      await salaryIncrementManagementApi.getUtils({
        company_id: 2,
        static: 'true',
      });
      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/salary-increment-management/utils/',
        {
          params: {
            company_id: 2,
            static: 'true',
          },
        }
      );
    });

    it('sends the employee flag to utils without renaming it to employee_id', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ employees: { results: [] } });
      await salaryIncrementManagementApi.getUtils({ company_id: 1, employee: 'true' });
      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/salary-increment-management/utils/',
        { params: { company_id: 1, employee: 'true' } }
      );
    });

    it('sends the list employee filter as employee_id', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ results: [] });
      await salaryIncrementManagementApi.get({ company_id: 1, employee: 'EMP-001' });
      const [url, { params }] = getSpy.mock.calls[0];
      expect(url).toBe('/api/salary_appraisal/salary-increment-management/fetch/');
      expect(params).toMatchObject({ company_id: 1, employee_id: 'EMP-001' });
      expect(params).not.toHaveProperty('employee');
    });

    it('calls getHistory with id or fallback to model-history', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ results: [] });
      await salaryIncrementManagementApi.getHistory(20);
      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/salary-increment-management/20/history/'
      );

      await salaryIncrementManagementApi.getHistory();
      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/salary-increment-management/model-history/'
      );
    });

    it('calls getModelHistory endpoint', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ results: [] });
      await salaryIncrementManagementApi.getModelHistory();
      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/salary-increment-management/model-history/',
        { params: {} }
      );
    });
  });

  // 6. Details Section Builder Verification
  describe('Details Section Builder', () => {
    it('correctly builds employee profile, timeline, and appraisal sections', () => {
      const sections = buildSalaryIncrementDetailsSections({
        id: 15,
        current_salary: '50000.00',
        increment_percentage: '10.00',
        final_increment: '5000.00',
        final_salary: '55000.00',
        effective_from: '2026-11-01',
        status: 'approved',
        status_display: 'Approved by Director',
        is_applied: true,
        applied_at: '2026-11-01T00:00:00Z',
        employee_details: {
          employee_full_name: 'John Smith',
          employee_id: 'EMP-500',
          employee_status: 'Active',
          employee_designation_name: 'Lead Architect',
          employee_department_name: 'Product Engineering',
        },
      });

      expect(sections).toHaveLength(3);
      const [employeeSec, timelineSec, appraisalSec] = sections;

      expect(employeeSec.title).toBe('Employee Profile');
      expect(employeeSec.fields.find((f) => f.label === 'Full Name')?.value).toBe('John Smith');
      expect(employeeSec.fields.find((f) => f.label === 'Employee ID')?.value).toBe('EMP-500');

      expect(timelineSec.title).toBe('Timeline & Lifecycle Status');
      expect(timelineSec.fields.find((f) => f.label === 'Status')?.value).toBe('Approved by Director');
      expect(timelineSec.fields.find((f) => f.label === 'Applied Status')?.value).toContain('Applied');

      expect(appraisalSec.title).toBe('Salary Appraisal Breakdown');
      expect(appraisalSec.fields.find((f) => f.label === 'Current Base Salary')?.value).toContain('50,000');
      expect(appraisalSec.fields.find((f) => f.label === 'Increment Rate')?.value).toBe('+10.00%');
      expect(appraisalSec.fields.find((f) => f.label === 'Final Proposed Salary')?.value).toContain('55,000');
    });

    it('correctly resolves title, subtitle, and stats cards from detail config', () => {
      const mockRecord = {
        id: 15,
        current_salary: '50000.00',
        final_salary: '55000.00',
        increment_percentage: '10.00',
        status: 'approved',
        status_display: 'Approved by Director',
        employee_details: {
          employee_full_name: 'John Smith',
          employee_id: 'EMP-500',
        },
      };

      expect(EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_DETAIL_CONFIG.title(mockRecord)).toBe('John Smith (EMP-500)');
      expect(EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_DETAIL_CONFIG.subtitle(mockRecord)).toContain('Current:');
      expect(EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_DETAIL_CONFIG.stats).toBeDefined();
      expect(EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_DETAIL_CONFIG.stats).toHaveLength(4);

      const [baseStat, rateStat, finalStat] = EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_DETAIL_CONFIG.stats;
      expect(baseStat.value(mockRecord)).toContain('50,000');
      expect(rateStat.value(mockRecord)).toBe('+10.00%');
      expect(finalStat.value(mockRecord)).toContain('55,000');
    });
  });
});
