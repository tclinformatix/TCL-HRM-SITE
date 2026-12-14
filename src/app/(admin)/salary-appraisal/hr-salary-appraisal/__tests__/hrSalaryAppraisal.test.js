import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { HR_SALARY_APPRAISAL_CONFIG } from '../config/module.config';
import { HR_SALARY_APPRAISAL_DETAIL_CONFIG } from '../config/detail.config';
import { hrSalaryAppraisalApi } from '../utils/hrSalaryAppraisalApi';
import {
  createSalaryAppraisalSchema,
  editSalaryAppraisalSchema,
} from '../config/form.config';
import { buildHrSalaryAppraisalDetailsSections } from '../config/detail.config';


describe('Employee Salary Appraisal Management (HR Salary Appraisal) Module', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Module Config Contract Test
  testModuleConfig(HR_SALARY_APPRAISAL_CONFIG);

  // 2. Generalized API Contract Test
  testCrudApi(hrSalaryAppraisalApi, {
    basePath: HR_SALARY_APPRAISAL_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  // 3. Generalized Zod Schema Validation Test
  testZodSchema(createSalaryAppraisalSchema, {
    validPayload: {
      employee: 'EMP-101',
      appraisal_type: 'increment',
      change_by: '12.50',
      final_designation: 4,
      final_salary_structure: 2,
      final_working_location: 1,
      final_department: 3,
      effective_from: '2026-11-01',
      exclude: false,
    },
    invalidCases: [
      {
        description: 'missing employee',
        payload: {
          employee: '',
          appraisal_type: 'increment',
          change_by: '12.50',
          final_designation: 4,
          final_salary_structure: 2,
          final_working_location: 1,
          final_department: 3,
          effective_from: '2026-11-01',
        },
        expectedPath: 'employee',
        expectedError: 'required',
      },
      {
        description: 'missing change_by percentage',
        payload: {
          employee: 'EMP-101',
          appraisal_type: 'increment',
          change_by: '',
          final_designation: 4,
          final_salary_structure: 2,
          final_working_location: 1,
          final_department: 3,
          effective_from: '2026-11-01',
        },
        expectedPath: 'change_by',
        expectedError: 'required',
      },
      {
        description: 'negative change percentage',
        payload: {
          employee: 'EMP-101',
          appraisal_type: 'increment',
          change_by: -5,
          final_designation: 4,
          final_salary_structure: 2,
          final_working_location: 1,
          final_department: 3,
          effective_from: '2026-11-01',
        },
        expectedPath: 'change_by',
        expectedError: 'greater than 0%',
      },
      {
        description: 'change percentage exceeding 500%',
        payload: {
          employee: 'EMP-101',
          appraisal_type: 'increment',
          change_by: 600,
          final_designation: 4,
          final_salary_structure: 2,
          final_working_location: 1,
          final_department: 3,
          effective_from: '2026-11-01',
        },
        expectedPath: 'change_by',
        expectedError: 'cannot exceed 500%',
      },
      {
        description: 'missing final designation',
        payload: {
          employee: 'EMP-101',
          appraisal_type: 'increment',
          change_by: '10.0',
          final_designation: '',
          final_salary_structure: 2,
          final_working_location: 1,
          final_department: 3,
          effective_from: '2026-11-01',
        },
        expectedPath: 'final_designation',
        expectedError: 'required',
      },
      {
        description: 'missing effective date',
        payload: {
          employee: 'EMP-101',
          appraisal_type: 'increment',
          change_by: '10.0',
          final_designation: 4,
          final_salary_structure: 2,
          final_working_location: 1,
          final_department: 3,
          effective_from: '',
        },
        expectedPath: 'effective_from',
        expectedError: 'required',
      },
    ],
  });

  // 4. Edit Schema Verification
  describe('editSalaryAppraisalSchema', () => {
    it('accepts payload without employee and with optional final_amount', () => {
      const res = editSalaryAppraisalSchema.safeParse({
        appraisal_type: 'decrement',
        change_by: '5.00',
        final_amount: '47500',
        final_designation: 2,
        final_salary_structure: 1,
        final_working_location: 1,
        final_department: 2,
        effective_from: '2026-12-01',
        exclude: true,
      });
      expect(res.success).toBe(true);
    });

    it('rejects non-finite final_salary values while accepting zero and finite nonnegative amounts', () => {
      const baseEdit = {
        final_designation: 2,
        final_salary_structure: 1,
        final_working_location: 1,
        final_department: 2,
        effective_from: '2026-12-01',
      };
      expect(
        createSalaryAppraisalSchema.safeParse({
          ...baseEdit,
          employee: 'EMP-101',
          final_salary: '1e309',
        }).success
      ).toBe(false);
      expect(
        editSalaryAppraisalSchema.safeParse({
          ...baseEdit,
          final_salary: Infinity,
        }).success
      ).toBe(false);
      expect(
        createSalaryAppraisalSchema.safeParse({
          ...baseEdit,
          employee: 'EMP-101',
          final_salary: '0',
        }).success
      ).toBe(true);
    });
  });

  // 5. Custom API Workflow Methods Verification
  describe('Custom API Workflow Methods', () => {
    it('calls getCurrentSalary with query params', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ base_salary: 50000 });
      const res = await hrSalaryAppraisalApi.getCurrentSalary({
        employee_id: 'EMP-101',
        company_id: '1',
      });
      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/hr-salary-appraisal/current-salary/',
        { params: { employee_id: 'EMP-101', company_id: '1' } }
      );
      expect(res.base_salary).toBe(50000);
    });

    it('calls getUtils with company and static options', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ appraisal_types: {} });
      await hrSalaryAppraisalApi.getUtils({
        company_id: 1,
        static: 'true',
      });
      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/hr-salary-appraisal/utils/',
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
      await hrSalaryAppraisalApi.getHistory(30);
      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/hr-salary-appraisal/30/history/'
      );

      await hrSalaryAppraisalApi.getHistory();
      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/hr-salary-appraisal/model-history/'
      );
    });

    it('calls getModelHistory endpoint with params', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ results: [] });
      await hrSalaryAppraisalApi.getModelHistory();
      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/hr-salary-appraisal/model-history/',
        { params: {} }
      );
    });

    it('calls submit endpoint via POST', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({ status: 'pending' });
      await hrSalaryAppraisalApi.submit(30);
      expect(postSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/hr-salary-appraisal/30/submit/'
      );
    });
  });

  // 6. Details Section Builder Verification
  describe('Details Section Builder', () => {
    it('correctly builds financial highlights, employee profile, and timeline sections', () => {
      const sections = buildHrSalaryAppraisalDetailsSections({
        id: 30,
        appraisal_type: 'increment',
        current_salary: '50000.00',
        change_by: '10.00',
        final_salary: '55000.00',
        effective_from: '2026-11-01',
        auto_created_approval_status: 'Approved',
        is_applied: true,
        is_skipped_from_policy: false,
        employee_details: {
          employee_full_name: 'Sarah Connor',
          employee_id: 'EMP-900',
          employee_status: 'Active',
          employee_designation_name: 'Senior Director',
          employee_department_name: 'Operations',
        },
      });

      expect(sections).toHaveLength(3);
      const [financialSec, employeeSec, timelineSec] = sections;

      expect(financialSec.title).toBe('Appraisal & Financial Highlights');
      expect(financialSec.fields.find((f) => f.label === 'Current Base Salary')?.value).toContain('50,000');
      expect(financialSec.fields.find((f) => f.label === 'Adjustment Rate')?.value).toBe('+10.00%');
      expect(financialSec.fields.find((f) => f.label === 'Final Approved Salary')?.value).toContain('55,000');

      expect(employeeSec.title).toBe('Employee Profile');
      expect(timelineSec.title).toBe('Timeline & Policy Details');
      expect(timelineSec.fields.find((f) => f.label === 'Approval Status')?.value).toBe('Approved');
      expect(timelineSec.fields.find((f) => f.label === 'Approval Status')?.type).toBe('status');
      expect(timelineSec.fields.find((f) => f.label === 'Applied Status')?.value).toBe('Applied');
      expect(timelineSec.fields.find((f) => f.label === 'Applied Status')?.type).toBe('status');
      expect(employeeSec.fields.find((f) => f.label === 'Employee Status')?.type).toBe('status');
    });
  });


  // 7. Details Page Configuration Contract
  describe('HR_SALARY_APPRAISAL_DETAIL_CONFIG', () => {
    it('defines canonical details actions matching backend contract and guideIds', () => {
      expect(HR_SALARY_APPRAISAL_DETAIL_CONFIG.actions).toEqual([
        'submit',
        'edit',
        'delete',
        'history',
      ]);
      expect(HR_SALARY_APPRAISAL_CONFIG.guideId).toBe('hr-salary-appraisal');
      expect(HR_SALARY_APPRAISAL_DETAIL_CONFIG.guideId).toBe('hr-salary-appraisal/detail');
    });

    it('resolves title correctly from employee_details', () => {
      const title = HR_SALARY_APPRAISAL_DETAIL_CONFIG.title({
        employee_details: { employee_full_name: 'John Doe', employee_id: 'EMP-001' },
      });
      expect(title).toBe('John Doe (EMP-001)');

      const fallbackTitle = HR_SALARY_APPRAISAL_DETAIL_CONFIG.title(null);
      expect(fallbackTitle).toBe('Salary Appraisal Details');
    });

    it('resolves subtitle with current vs proposed salary', () => {
      const subtitle = HR_SALARY_APPRAISAL_DETAIL_CONFIG.subtitle({
        current_salary: '50000',
        final_salary: '55000',
        change_by: '10.00',
        appraisal_type: 'increment',
      });
      expect(subtitle).toContain('Current: ৳50,000.00');
      expect(subtitle).toContain('Proposed: ৳55,000.00 (+10.00%)');
    });

    it('resolves status from approval_status, workflow_status, is_applied, or auto_created_approval_status', () => {
      expect(
        HR_SALARY_APPRAISAL_DETAIL_CONFIG.status({
          approval_status: 'pending',
          workflow_status: 'scheduled',
        })
      ).toBe('pending');
      expect(
        HR_SALARY_APPRAISAL_DETAIL_CONFIG.status({
          approval_status: '',
          workflow_status: 'applied',
        })
      ).toBe('applied');
      expect(
        HR_SALARY_APPRAISAL_DETAIL_CONFIG.status({ is_applied: true })
      ).toBe('applied');
      expect(
        HR_SALARY_APPRAISAL_DETAIL_CONFIG.status({ is_applied: false })
      ).toBe('scheduled');
      expect(
        HR_SALARY_APPRAISAL_DETAIL_CONFIG.status({
          is_applied: false,
          auto_created_approval_status: 'Rejected',
        })
      ).toBe('Rejected');
      expect(
        HR_SALARY_APPRAISAL_DETAIL_CONFIG.status({
          is_applied: false,
          auto_created_approval_status: 'Pending',
        })
      ).toBe('Pending');
      expect(
        HR_SALARY_APPRAISAL_DETAIL_CONFIG.status({
          is_applied: false,
          auto_created_approval_status: 'Approved',
        })
      ).toBe('scheduled');
      expect(
        HR_SALARY_APPRAISAL_DETAIL_CONFIG.status({ auto_created_approval_status: 'Approved' })
      ).toBe('Approved');
      expect(
        HR_SALARY_APPRAISAL_DETAIL_CONFIG.status({
          is_applied: false,
          auto_created: false,
          auto_created_approval_status: 'Pending',
        })
      ).toBe('scheduled');
    });
  });

  // 8. Module Header Actions Contract
  describe('HR_SALARY_APPRAISAL_CONFIG Actions', () => {
    it('declares create, export, excel_export, and modelHistory in headerActions', () => {
      expect(HR_SALARY_APPRAISAL_CONFIG.headerActions).toContain('create');
      expect(HR_SALARY_APPRAISAL_CONFIG.headerActions).toContain('export');
      expect(HR_SALARY_APPRAISAL_CONFIG.headerActions).toContain('excel_export');
      expect(HR_SALARY_APPRAISAL_CONFIG.headerActions).toContain('modelHistory');
    });
  });
});


