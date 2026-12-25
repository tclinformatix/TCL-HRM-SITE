import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { AUTOMATED_SALARY_APPRAISAL_CONFIG } from '../config/module.config';
import { AUTOMATED_SALARY_APPRAISAL_DETAIL_CONFIG } from '../config/detail.config';
import { automatedSalaryAppraisalApi } from '../utils/automatedSalaryAppraisalApi';
import { approveSalaryAppraisalSchema } from '../config/form.config';
import {
  buildAutomatedSalaryAppraisalTableConfig,
  useAutomatedSalaryAppraisalTableConfig,
} from '../hooks/useAutomatedSalaryAppraisalTableConfig';

const sampleDetails = {
  id: 427,
  company_details: {
    id: 1,
    name: 'Tanvir Constructions Limited',
  },
  employee_details: {
    employee_id: 'TCL10009',
    employee_full_name: 'Md. Imran Islam',
    employee_status: 'Active',
    employee_department_name: 'Civil Engineering',
    employee_designation_name: 'Project Manager (PM)',
  },
  appraisal_type: 'increment',
  appraisal_type_display: 'INCREMENT',
  current_salary: '105000.00',
  change_by: '10.00',
  final_salary: '115500.00',
  current_designation_details: {
    id: 37,
    title: 'Project Manager (PM)',
  },
  current_salary_structure_details: {
    id: 10,
    structure_name: 'Managers',
  },
  current_working_location_details: {
    id: 1,
    name: 'Head Office',
  },
  current_department_details: {
    id: 14,
    name: 'Civil Engineering',
  },
  final_designation_details: {
    id: 37,
    title: 'Project Manager (PM)',
  },
  final_salary_structure_details: {
    id: 10,
    structure_name: 'Managers',
  },
  final_working_location_details: {
    id: 1,
    name: 'Head Office',
  },
  final_department_details: {
    id: 14,
    name: 'Civil Engineering',
  },
  effective_from: '2026-10-07',
  effective_to: null,
  is_applied: false,
  applied_at: null,
  auto_created: true,
  auto_created_approval_status: 'Rejected',
  is_skipped_from_policy: false,
  created_at: '2026-10-07T13:44:30.525690+06:00',
  updated_at: '2026-10-07T13:44:30.525694+06:00',
  can_edit: false,
  can_delete: false,
  can_approve: false,
  can_reject: false,
};

const sampleListItem = {
  id: 427,
  employee_details: {
    employee_id: 'TCL10009',
    employee_full_name: 'Md. Imran Islam',
    employee_status: 'Active',
    employee_department_name: 'Civil Engineering',
    employee_designation_name: 'Project Manager (PM)',
  },
  appraisal_type: 'increment',
  appraisal_type_display: 'INCREMENT',
  current_salary: '105000.00',
  change_by: '10.00',
  final_salary: '115500.00',
  effective_from: '2026-10-07',
  effective_to: null,
  is_applied: false,
  auto_created: true,
  auto_created_approval_status: 'Rejected',
  created_at: '2026-10-07T13:44:30.525690+06:00',
};

describe('Automated Salary Appraisals Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Module Config Contract Test
  testModuleConfig(AUTOMATED_SALARY_APPRAISAL_CONFIG);

  // 2. Detail Config Contract Test
  describe('Detail Config Contract', () => {
    it('resolves title directly from employee_details without fallback guessing', () => {
      const title = AUTOMATED_SALARY_APPRAISAL_DETAIL_CONFIG.title(sampleDetails);
      expect(title).toBe('Md. Imran Islam (TCL10009)');
    });

    it('resolves subtitle directly from company_details, appraisal_type_display, and change_by', () => {
      const subtitle = AUTOMATED_SALARY_APPRAISAL_DETAIL_CONFIG.subtitle(sampleDetails);
      expect(subtitle).toBe('Tanvir Constructions Limited • INCREMENT: 10.00%');
    });

    it('resolves status directly from auto_created_approval_status', () => {
      const status = AUTOMATED_SALARY_APPRAISAL_DETAIL_CONFIG.status(sampleDetails);
      expect(status).toBe('Rejected');
    });

    it('defines actions including approve, reject, delete, and history', () => {
      const actions = AUTOMATED_SALARY_APPRAISAL_DETAIL_CONFIG.actions;
      expect(actions).toHaveLength(4);
      expect(actions.some((a) => (typeof a === 'string' ? a : a.key) === 'approve')).toBe(true);
      expect(actions.some((a) => (typeof a === 'string' ? a : a.key) === 'reject')).toBe(true);
      expect(actions.some((a) => (typeof a === 'string' ? a : a.key) === 'delete')).toBe(true);
      expect(actions.some((a) => (typeof a === 'string' ? a : a.key) === 'history')).toBe(true);
    });

    it('builds sections strictly matching the exact API payload contract', () => {
      const sections = AUTOMATED_SALARY_APPRAISAL_DETAIL_CONFIG.sections(sampleDetails);
      expect(sections).toHaveLength(3);

      const [financialSec, employeeSec, timelineSec] = sections;

      // Financial highlights
      expect(financialSec.title).toBe('Appraisal & Financial Highlights');
      expect(financialSec.collapsible).toBe(true);
      expect(financialSec.fields.find((f) => f.label === 'Current Base Salary')?.value).toContain('105,000');
      expect(financialSec.fields.find((f) => f.label === 'Appraisal Type')?.value).toBe('INCREMENT');
      expect(financialSec.fields.find((f) => f.label === 'Adjustment Rate')?.value).toBe('+10.00%');
      expect(financialSec.fields.find((f) => f.label === 'Final Approved Salary')?.value).toContain('115,500');
      expect(financialSec.fields.find((f) => f.label === 'Applied Status')?.value).toBe('Pending');

      // Employee Profile
      expect(employeeSec.title).toBe('Employee Profile');
      expect(employeeSec.collapsible).toBe(true);
      expect(employeeSec.fields.find((f) => f.label === 'Full Name')?.value).toBe('Md. Imran Islam');
      expect(employeeSec.fields.find((f) => f.label === 'Employee ID')?.value).toBe('TCL10009');
      expect(employeeSec.fields.find((f) => f.label === 'Company')?.value).toBe('Tanvir Constructions Limited');
      expect(employeeSec.fields.find((f) => f.label === 'Department')?.value).toBe('Civil Engineering');
      expect(employeeSec.fields.find((f) => f.label === 'Designation')?.value).toBe('Project Manager (PM)');
      expect(employeeSec.fields.find((f) => f.label === 'Employee Status')?.value).toBe('Active');

      // Timeline & Policy Details
      expect(timelineSec.title).toBe('Timeline & Policy Details');
      expect(timelineSec.collapsible).toBe(true);
      expect(timelineSec.fields.find((f) => f.label === 'Approval Status')?.value).toBe('Rejected');
      expect(timelineSec.fields.find((f) => f.label === 'Policy Excluded')?.value).toBe('No');
    });

    it('safely handles partial records without crashing and declares guideIds', () => {
      expect(() => AUTOMATED_SALARY_APPRAISAL_DETAIL_CONFIG.sections({})).not.toThrow();
      expect(AUTOMATED_SALARY_APPRAISAL_CONFIG.guideId).toBe('auto-created-appraisals');
      expect(AUTOMATED_SALARY_APPRAISAL_DETAIL_CONFIG.guideId).toBe('auto-created-appraisals/detail');
    });
  });

  // 3. Generalized API Contract Test
  testCrudApi(automatedSalaryAppraisalApi, {
    basePath: AUTOMATED_SALARY_APPRAISAL_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'delete'],
  });

  // 4. Generalized Zod Schema Validation Test for Approval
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
        description: 'zero change percentage',
        payload: {
          change_by: 0,
          final_designation: 3,
          final_salary_structure: 2,
          final_working_location: 1,
          final_department: 4,
        },
        expectedPath: 'change_by',
        expectedError: 'greater than 0%',
      },
      {
        description: 'change percentage that rounds to 0.00',
        payload: {
          change_by: '0.001',
          final_designation: 3,
          final_salary_structure: 2,
          final_working_location: 1,
          final_department: 4,
        },
        expectedPath: 'change_by',
        expectedError: 'greater than 0%',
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

  // 5. Custom API Workflow Methods Verification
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

    it('calls getUtils with company and static options and normalizes companyId', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ appraisal_types: {} });
      await automatedSalaryAppraisalApi.getUtils({
        companyId: 2,
        static: 'true',
      });
      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/company-salary-appraisal/utils/',
        {
          params: {
            company_id: 2,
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

  // 6. Table Configuration Direct Access Verification
  describe('Table Configuration Hook', () => {
    it('provides columns that access row fields directly without fallback guessing', () => {
      const { columns, actions } = buildAutomatedSalaryAppraisalTableConfig();
      expect(columns).toBeDefined();
      expect(actions).toEqual(['view', 'history']);
      expect(AUTOMATED_SALARY_APPRAISAL_CONFIG.listActions).toEqual(['view', 'history']);
      expect(AUTOMATED_SALARY_APPRAISAL_CONFIG.headerActions).toEqual(['modelHistory']);

      const employeeCol = columns.find((c) => c.key === 'employee');
      expect(employeeCol).toBeDefined();

      const renderedEmployee = employeeCol.render(null, sampleListItem);
      expect(renderedEmployee).toBeDefined();

      const typeCol = columns.find((c) => c.key === 'appraisal_type');
      expect(typeCol).toBeDefined();
      const renderedType = typeCol.render(null, sampleListItem);
      expect(renderedType).toBeDefined();
      expect(renderedType.props.children).toBe('Increment');
      expect(renderedType.props.variant).toBe('success');

      const statusCol = columns.find((c) => c.key === 'auto_created_approval_status');
      expect(statusCol).toBeDefined();
    });
  });
});
