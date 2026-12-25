import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG } from '../config/module.config';
import { EMPLOYEE_SALARY_INCREMENT_REQUEST_DETAIL_CONFIG } from '../config/detail.config';
import { employeeSalaryIncrementRequestApi } from '../utils/employeeSalaryIncrementRequestApi';
import {
  salaryIncrementRequestSchema,
  editSalaryIncrementRequestSchema,
} from '../config/form.config';
import { buildEmployeeSalaryIncrementRequestTableConfig } from '../hooks/useEmployeeSalaryIncrementRequestTableConfig';

const MOCK_FETCH_ROW = {
  id: 10,
  employee_details: {
    employee_id: 'TCL99999',
    employee_full_name: 'TCL Informatix Ltd Admin',
    employee_status: 'Active',
    employee_department_name: 'test 4',
    employee_designation_name: 'test-1',
  },
  status: 'pending',
  status_display: 'Pending',
  current_salary: '10000.00',
  increment_percentage: '10.00',
  final_salary: '11000.00',
  effective_from: '2026-11-01',
  effective_to: null,
  created_by_hr: true,
  is_applied: false,
  created_at: '2026-10-08T10:45:39.555373+06:00',
  can_edit: false,
};

const MOCK_DETAILS_DATA = {
  id: 10,
  company_id: 1,
  employee_details: {
    employee_id: 'TCL99999',
    employee_full_name: 'TCL Informatix Ltd Admin',
    employee_status: 'Active',
    employee_department_name: 'test 4',
    employee_designation_name: 'test-1',
  },
  status: 'pending',
  status_display: 'Pending',
  created_by_hr: true,
  current_salary: '10000.00',
  increment_percentage: '10.00',
  final_increment: '1000.00',
  final_salary: '11000.00',
  current_designation_details: {
    id: 460,
    title: 'test-1',
  },
  current_salary_structure_details: {
    id: 31,
    structure_name: 'test 1 (Copy)',
  },
  current_working_location_details: {
    id: 1,
    name: 'Head Office',
  },
  current_department_details: {
    id: 156,
    name: 'test 4',
  },
  final_designation: 455,
  final_designation_details: {
    id: 455,
    title: 'Sint id eiusmod vita',
  },
  final_salary_structure: 10,
  final_salary_structure_details: {
    id: 10,
    structure_name: 'Managers',
  },
  final_working_location: 11,
  final_working_location_details: {
    id: 11,
    name: 'Pabna Bridge Project',
  },
  final_department: 149,
  final_department_details: {
    id: 149,
    name: 'Store',
  },
  effective_from: '2026-11-01',
  effective_to: null,
  remarks: '123',
  is_applied: false,
  applied_at: null,
  created_at: '2026-10-08T10:45:39.555373+06:00',
  updated_at: '2026-10-08T10:45:41.960583+06:00',
  can_edit: false,
  can_cancel: false,
  can_submit: false,
};

describe('Employee Salary Increment Request Module (Enterprise Refactor)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Module Config Contract Test
  testModuleConfig(EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG);

  describe('Module Configuration Constraints', () => {
    it('configures self-service employee access without mandatory company filter or unsupported history endpoints', () => {
      expect(EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.requireCompany).toBe(false);
      expect(EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.createLabel).toBe('New Increment Request');
      expect(EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.emptyText).toBe('No salary increment requests found.');
      expect(EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.filterKeys).toContain('status');
      expect(EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.headerActions).toEqual(['create']);
      expect(EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.listActions).toEqual(['view']);
      expect(EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.guideId).toBe('employee-salary-increment-request');
      expect(EMPLOYEE_SALARY_INCREMENT_REQUEST_DETAIL_CONFIG.guideId).toBe('employee-salary-increment-request/detail');
    });
  });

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

  // 4. Edit Schema & Date Range Verification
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

    it('rejects non-numeric increment_percentage and inverted effective date range', () => {
      const badPct = salaryIncrementRequestSchema.safeParse({
        increment_percentage: 'not-a-number',
        final_designation: 5,
        final_salary_structure: 2,
        final_working_location: 1,
        final_department: 4,
        effective_from: '2026-12-01',
      });
      expect(badPct.success).toBe(false);

      const badRange = editSalaryIncrementRequestSchema.safeParse({
        increment_percentage: '10.00',
        final_designation: 5,
        final_salary_structure: 2,
        final_working_location: 1,
        final_department: 4,
        effective_from: '2026-12-15',
        effective_to: '2026-12-01',
      });
      expect(badRange.success).toBe(false);
      expect(badRange.error.issues[0].path).toEqual(['effective_to']);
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
  });

  // 6. Declarative Details Configuration Verification
  describe('EMPLOYEE_SALARY_INCREMENT_REQUEST_DETAIL_CONFIG', () => {
    it('resolves title cleanly from employee details', () => {
      const title = EMPLOYEE_SALARY_INCREMENT_REQUEST_DETAIL_CONFIG.title(MOCK_DETAILS_DATA);
      expect(title).toBe('TCL Informatix Ltd Admin (TCL99999)');
    });

    it('resolves subtitle cleanly from salary and percentage values', () => {
      const subtitle = EMPLOYEE_SALARY_INCREMENT_REQUEST_DETAIL_CONFIG.subtitle(MOCK_DETAILS_DATA);
      expect(subtitle).toContain('Current:');
      expect(subtitle).toContain('Proposed:');
      expect(subtitle).toContain('+10.00%');
    });

    it('resolves status cleanly from record', () => {
      const status = EMPLOYEE_SALARY_INCREMENT_REQUEST_DETAIL_CONFIG.status(MOCK_DETAILS_DATA);
      expect(status).toBe('Pending');
    });

    it('declares essential workflow actions matching backend contract (edit, submit, cancel)', () => {
      const actions = EMPLOYEE_SALARY_INCREMENT_REQUEST_DETAIL_CONFIG.actions.map(
        (a) => (typeof a === 'string' ? a : a.key)
      );
      expect(actions).toEqual(['edit', 'submit', 'cancel']);
    });

    it('builds comprehensive details sections from real API payload', () => {
      const sections = EMPLOYEE_SALARY_INCREMENT_REQUEST_DETAIL_CONFIG.sections(MOCK_DETAILS_DATA);
      expect(sections).toHaveLength(3);

      const [employeeSec, statusSec, financialSec] = sections;

      expect(employeeSec.title).toBe('Employee Overview');
      expect(employeeSec.fields.find((f) => f.label === 'Employee Name')?.value).toBe('TCL Informatix Ltd Admin');
      expect(employeeSec.fields.find((f) => f.label === 'Employee ID')?.value).toBe('TCL99999');

      expect(statusSec.title).toBe('Request Information & Status');
      expect(statusSec.fields.find((f) => f.label === 'Request Status')?.value).toBe('Pending');
      expect(statusSec.fields.find((f) => f.label === 'Origin / Submitter')?.value).toBe('Created by HR');

      expect(financialSec.title).toBe('Increment & Financial Details');
      expect(financialSec.fields.find((f) => f.label === 'Increment Percentage')?.value).toBe('+10.00%');
      expect(financialSec.fields.find((f) => f.label === 'Current Base Salary')?.value).toContain('10,000');
      expect(financialSec.fields.find((f) => f.label === 'Proposed Final Salary')?.value).toContain('11,000');
    });
  });

  // 7. Table Configuration Verification
  describe('useEmployeeSalaryIncrementRequestTableConfig', () => {
    it('defines columns matching fetch response schema', () => {
      const { columns } = buildEmployeeSalaryIncrementRequestTableConfig();

      const columnKeys = columns.map((c) => c.key);
      expect(columnKeys).toContain('employee');
      expect(columnKeys).toContain('current_salary');
      expect(columnKeys).toContain('increment_percentage');
      expect(columnKeys).toContain('final_salary');
      expect(columnKeys).toContain('effective_from');
      expect(columnKeys).toContain('created_by_hr');
      expect(columnKeys).toContain('status');
    });

    it('renders employee and salary cells correctly', () => {
      const { columns } = buildEmployeeSalaryIncrementRequestTableConfig();

      const salaryCol = columns.find((c) => c.key === 'current_salary');
      const renderedSalary = renderToStaticMarkup(
        salaryCol.render(MOCK_FETCH_ROW.current_salary, MOCK_FETCH_ROW)
      );
      expect(renderedSalary).toContain('10,000');

      const pctCol = columns.find((c) => c.key === 'increment_percentage');
      const renderedPct = pctCol.render(MOCK_FETCH_ROW.increment_percentage, MOCK_FETCH_ROW);
      expect(renderedPct.props.children).toBe('+10.00%');
    });
  });
});
