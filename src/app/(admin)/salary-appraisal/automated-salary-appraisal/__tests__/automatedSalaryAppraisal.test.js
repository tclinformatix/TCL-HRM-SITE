import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { AUTOMATED_SALARY_APPRAISAL_CONFIG } from '../config/module.config';
import { automatedSalaryAppraisalApi } from '../utils/automatedSalaryAppraisalApi';
import { approveSalaryAppraisalSchema } from '../schemas/automatedSalaryAppraisalSchema';
import { buildAutomatedSalaryAppraisalDetailsSections } from '../hooks/useAutomatedSalaryAppraisalDetailsConfig';

describe('Automated Salary Appraisals Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Module Config Contract Test
  testModuleConfig(AUTOMATED_SALARY_APPRAISAL_CONFIG);

  // 2. Generalized API Contract Test
  testCrudApi(automatedSalaryAppraisalApi, {
    basePath: AUTOMATED_SALARY_APPRAISAL_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'delete'],
  });

  // 3. Generalized Zod Schema Validation Test for Approval
  testZodSchema(approveSalaryAppraisalSchema, {
    validPayload: {
      change_by: '10.00',
      final_designation: 3,
      final_salary_structure: 2,
      final_working_location: 1,
      final_department: 4,
    },
    invalidCases: [
      {
        description: 'missing change percentage',
        payload: {
          change_by: '',
          final_designation: 3,
          final_salary_structure: 2,
          final_working_location: 1,
          final_department: 4,
        },
        expectedPath: 'change_by',
        expectedError: 'required',
      },
      {
        description: 'negative change percentage',
        payload: {
          change_by: -5,
          final_designation: 3,
          final_salary_structure: 2,
          final_working_location: 1,
          final_department: 4,
        },
        expectedPath: 'change_by',
        expectedError: 'cannot be negative',
      },
      {
        description: 'change percentage exceeding 500%',
        payload: {
          change_by: 550,
          final_designation: 3,
          final_salary_structure: 2,
          final_working_location: 1,
          final_department: 4,
        },
        expectedPath: 'change_by',
        expectedError: 'cannot exceed 500%',
      },
      {
        description: 'missing final designation',
        payload: {
          change_by: '10.00',
          final_designation: '',
          final_salary_structure: 2,
          final_working_location: 1,
          final_department: 4,
        },
        expectedPath: 'final_designation',
        expectedError: 'required',
      },
      {
        description: 'missing final salary structure',
        payload: {
          change_by: '10.00',
          final_designation: 3,
          final_salary_structure: '',
          final_working_location: 1,
          final_department: 4,
        },
        expectedPath: 'final_salary_structure',
        expectedError: 'required',
      },
      {
        description: 'missing final working location',
        payload: {
          change_by: '10.00',
          final_designation: 3,
          final_salary_structure: 2,
          final_working_location: '',
          final_department: 4,
        },
        expectedPath: 'final_working_location',
        expectedError: 'required',
      },
      {
        description: 'missing final department',
        payload: {
          change_by: '10.00',
          final_designation: 3,
          final_salary_structure: 2,
          final_working_location: 1,
          final_department: '',
        },
        expectedPath: 'final_department',
        expectedError: 'required',
      },
    ],
  });

  // 4. Custom API Workflow Methods Verification
  describe('Custom API Workflow Methods', () => {
    it('calls approve endpoint with PATCH and record id with payload', async () => {
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValueOnce({ success: true });
      const payload = {
        change_by: '8.00',
        final_designation: 4,
        final_salary_structure: 2,
        final_working_location: 1,
        final_department: 3,
      };
      await automatedSalaryAppraisalApi.approve(12, payload);
      expect(patchSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/company-salary-appraisal/12/approve/',
        payload
      );
    });

    it('calls reject endpoint with PATCH and record id', async () => {
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValueOnce({ success: true });
      await automatedSalaryAppraisalApi.reject(12, { reason: 'Policy criteria unmet' });
      expect(patchSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/company-salary-appraisal/12/reject/',
        { reason: 'Policy criteria unmet' }
      );
    });

    it('calls getUtils with company and static options', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ appraisal_types: {} });
      await automatedSalaryAppraisalApi.getUtils({
        company_id: 1,
        static: 'true',
      });
      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/company-salary-appraisal/utils/',
        {
          params: {
            company_id: 1,
            static: 'true',
          },
        }
      );
    });

    it('calls getHistory with id or fallback to model-history', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ results: [] });
      await automatedSalaryAppraisalApi.getHistory(15);
      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/company-salary-appraisal/15/history/'
      );

      await automatedSalaryAppraisalApi.getHistory();
      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/company-salary-appraisal/model-history/'
      );
    });

    it('calls getModelHistory endpoint with params', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ results: [] });
      await automatedSalaryAppraisalApi.getModelHistory();
      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/company-salary-appraisal/model-history/',
        { params: {} }
      );
    });
  });

  // 5. Details Section Builder Verification
  describe('Details Section Builder', () => {
    it('correctly builds financial highlights, employee profile, and timeline sections', () => {
      const sections = buildAutomatedSalaryAppraisalDetailsSections({
        id: 12,
        appraisal_type: 'increment',
        current_salary: '45000.00',
        change_by: '8.00',
        final_salary: '48600.00',
        effective_from: '2026-11-01',
        auto_created_approval_status: 'Approved',
        is_applied: true,
        is_skipped_from_policy: false,
        evaluation_cycle: 'Q4 Annual Appraisal Policy Run',
        employee_details: {
          employee_full_name: 'David Miller',
          employee_id: 'EMP-777',
          employee_status: 'Active',
          employee_designation_name: 'Data Analyst',
          employee_department_name: 'Analytics',
        },
      });

      expect(sections).toHaveLength(3);
      const [financialSec, employeeSec, timelineSec] = sections;

      expect(financialSec.title).toBe('Appraisal & Financial Highlights');
      expect(financialSec.fields.find((f) => f.label === 'Current Base Salary')?.value).toContain('45,000');
      expect(financialSec.fields.find((f) => f.label === 'Adjustment Rate')?.value).toBe('+8.00%');
      expect(financialSec.fields.find((f) => f.label === 'Final Approved Salary')?.value).toContain('48,600');

      expect(employeeSec.title).toBe('Employee Profile');
      expect(employeeSec.fields.find((f) => f.label === 'Full Name')?.value).toBe('David Miller');
      expect(employeeSec.fields.find((f) => f.label === 'Employee ID')?.value).toBe('EMP-777');

      expect(timelineSec.title).toBe('Timeline & Policy Details');
      expect(timelineSec.fields.find((f) => f.label === 'Approval Status')?.value).toBe('Approved');
      expect(timelineSec.fields.find((f) => f.label === 'Appraisal Cycle')?.value).toBe('Q4 Annual Appraisal Policy Run');
    });
  });
});
