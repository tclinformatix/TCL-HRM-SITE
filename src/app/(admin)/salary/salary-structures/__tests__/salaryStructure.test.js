import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { SALARY_STRUCTURE_CONFIG } from '../config/module.config';
import { salaryStructureApi } from '../utils/salaryStructureApi';
import {
  salaryStructureSchema,
  editSalaryStructureSchema,
  salaryStructureFormConfig,
} from '../config/form.config';
import {
  SALARY_STRUCTURE_DETAILS_CONFIG,
  buildSalaryStructureDetailsSections,
} from '../config/detail.config';
import {
  useSalaryStructureTableConfig,
  buildSalaryStructureTableColumns,
} from '../hooks/useSalaryStructureTableConfig';
import {
  buildAssignedEmployeesTableConfig,
  useAssignedEmployeesTableConfig,
  ASSIGNED_EMPLOYEES_SEARCH_KEYS,
} from '../hooks/useAssignedEmployeesTableConfig';
import SalaryStructureComponentsCard from '../components/SalaryStructureComponentsCard';

describe('Salary Structure Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Config Contract Test
  testModuleConfig(SALARY_STRUCTURE_CONFIG);

  // 2. Generalized API Contract Test
  testCrudApi(salaryStructureApi, {
    basePath: SALARY_STRUCTURE_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete', 'clone'],
  });

  // 3. Generalized Zod Schema Validation Test
  testZodSchema(salaryStructureSchema, {
    validPayload: {
      company: 1,
      structure_name: 'Executive Management Structure',
      salary_grade: 3,
      salary_type: 'BASE_SALARY',
      base_salary: '85000',
      allowances: [1, 2],
      deductions: [1],
      is_active: true,
      description: 'Standard pay structure for department heads',
    },
    invalidCases: [
      {
        description: 'missing company selection',
        payload: {
          company: '',
          structure_name: 'Executive Management Structure',
          salary_grade: 3,
          salary_type: 'BASE_SALARY',
          base_salary: '85000',
        },
        expectedPath: 'company',
        expectedError: 'required',
      },
      {
        description: 'missing structure name',
        payload: {
          company: 1,
          structure_name: '',
          salary_grade: 3,
          salary_type: 'BASE_SALARY',
          base_salary: '85000',
        },
        expectedPath: 'structure_name',
        expectedError: 'required',
      },
      {
        description: 'missing salary grade',
        payload: {
          company: 1,
          structure_name: 'Executive Management Structure',
          salary_grade: '',
          salary_type: 'BASE_SALARY',
          base_salary: '85000',
        },
        expectedPath: 'salary_grade',
        expectedError: 'required',
      },
      {
        description: 'missing or invalid base salary when salary_type is BASE_SALARY',
        payload: {
          company: 1,
          structure_name: 'Executive Management Structure',
          salary_grade: 3,
          salary_type: 'BASE_SALARY',
          base_salary: '0',
        },
        expectedPath: 'base_salary',
        expectedError: 'positive amount',
      },
      {
        description: 'null company selection is rejected instead of coerced to "null"',
        payload: {
          company: null,
          structure_name: 'Executive Management Structure',
          salary_grade: 3,
          salary_type: 'BASE_SALARY',
          base_salary: '85000',
        },
        expectedPath: 'company',
        expectedError: 'required',
      },
      {
        description: 'null salary grade is rejected instead of coerced to "null"',
        payload: {
          company: 1,
          structure_name: 'Executive Management Structure',
          salary_grade: null,
          salary_type: 'BASE_SALARY',
          base_salary: '85000',
        },
        expectedPath: 'salary_grade',
        expectedError: 'required',
      },
      {
        description: 'missing or invalid hourly rate when salary_type is HOURLY',
        payload: {
          company: 1,
          structure_name: 'Hourly Consultant Structure',
          salary_grade: 3,
          salary_type: 'HOURLY',
          hourly_rate: '-500',
        },
        expectedPath: 'hourly_rate',
        expectedError: 'positive amount',
      },
    ],
  });

  // 4. Form Config & Edit Schema Isolation
  describe('Form Config & Edit Schema Isolation', () => {
    it('exports a valid salaryStructureFormConfig definition', () => {
      expect(salaryStructureFormConfig).toBeDefined();
      expect(salaryStructureFormConfig.schema).toBe(salaryStructureSchema);
      expect(salaryStructureFormConfig.editSchema).toBe(editSalaryStructureSchema);
    });

    it('allows edit schema without re-specifying company', () => {
      const validEditPayload = {
        structure_name: 'Updated Structure Name',
        salary_grade: 4,
        salary_type: 'BASE_SALARY',
        base_salary: '95000',
        is_active: true,
      };
      const result = editSalaryStructureSchema.safeParse(validEditPayload);
      expect(result.success).toBe(true);
    });

    it('validates hourly rate in edit mode for HOURLY type', () => {
      const invalidEditPayload = {
        structure_name: 'Updated Hourly Structure',
        salary_grade: 4,
        salary_type: 'HOURLY',
        hourly_rate: '',
      };
      const result = editSalaryStructureSchema.safeParse(invalidEditPayload);
      expect(result.success).toBe(false);
      expect(result.error.issues[0].message).toContain('positive amount');
    });
  });

  // 5. Details Sections Config Test
  describe('Salary Structure Details Sections Config', () => {
    it('returns the standard Structure Specifications section with formatted fields', () => {
      const mockDetails = {
        id: 7,
        structure_name: 'Senior Engineering Compensation',
        salary_type: 'BASE_SALARY',
        base_salary: '90000.00',
        employees_count: 14,
        is_active: true,
        company_details: {
          name: 'Tanvir Constructions Limited',
          short_name: 'TCL',
        },
        salary_grade_details: {
          grade_name: 'Engineering Grade 4',
          grade_code: 'ENG-G4',
        },
        description: 'Full compensation package including allowances and deductions',
      };

      const sections = buildSalaryStructureDetailsSections(mockDetails);
      expect(sections).toHaveLength(1);
      expect(sections[0].title).toBe('Structure Specifications');

      const fields = sections[0].fields;
      expect(fields.find((f) => f.label === 'Structure Name')?.value).toBe(
        'Senior Engineering Compensation'
      );
      expect(fields.find((f) => f.label === 'Company')?.value).toBe(
        'Tanvir Constructions Limited (TCL)'
      );
      expect(fields.find((f) => f.label === 'Salary Grade')?.value).toBe(
        'Engineering Grade 4 [ENG-G4]'
      );
      expect(fields.find((f) => f.label === 'Salary Type')?.value).toBe(
        'Base Salary (Monthly)'
      );
      expect(fields.find((f) => f.label === 'Assigned Employees')?.value).toBe(
        '14 Employees'
      );
      expect(fields.find((f) => f.label === 'Record Status')?.value).toBe('ACTIVE');
    });

    it('formats hourly compensation properly for HOURLY salary type', () => {
      const mockDetails = {
        id: 8,
        structure_name: 'Part-Time Inspector Structure',
        salary_type: 'HOURLY',
        hourly_rate: '850.00',
        employees_count: 1,
        is_active: false,
      };

      const sections = buildSalaryStructureDetailsSections(mockDetails);
      const fields = sections[0].fields;
      expect(fields.find((f) => f.label === 'Salary Type')?.value).toBe('Hourly Rate');
      expect(fields.find((f) => f.label === 'Compensation Amount')?.value).toContain('/ hr');
      expect(fields.find((f) => f.label === 'Assigned Employees')?.value).toBe(
        '1 Employee'
      );
      expect(fields.find((f) => f.label === 'Record Status')?.value).toBe('INACTIVE');
    });

    it('inherits detailsActions directly from SALARY_STRUCTURE_CONFIG as Single Source of Truth', () => {
      expect(SALARY_STRUCTURE_DETAILS_CONFIG.actions).toBe(SALARY_STRUCTURE_CONFIG.detailsActions);
      expect(SALARY_STRUCTURE_DETAILS_CONFIG.actions.map((a) => a.key)).toEqual([
        'breakdown',
        'edit',
        'validate',
        'compare',
        'clone',
        'delete',
        'history',
      ]);
    });
  });

  // 6. Specialized Lifecycle API Methods
  describe('Specialized Lifecycle API Methods', () => {
    it('calls getBreakdown with structure ID', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ breakdown: {} });
      await salaryStructureApi.getBreakdown(7, { base_salary: 80000 });
      expect(spy).toHaveBeenCalledWith(
        expect.stringContaining('/7/breakdown/'),
        expect.objectContaining({ params: { base_salary: 80000 } })
      );
    });

    it('calls validate with structure ID', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ valid: true });
      await salaryStructureApi.validate(7);
      expect(spy).toHaveBeenCalledWith(expect.stringContaining('/7/validate/'));
    });

    it('calls compare with structure list in request body', async () => {
      const spy = vi.spyOn(http, 'post').mockResolvedValueOnce({ comparison: [] });
      await salaryStructureApi.compare({ structures: [7, 8], base_salary: '70000' });
      expect(spy).toHaveBeenCalledWith(
        expect.stringContaining('/compare/'),
        expect.objectContaining({ structures: [7, 8], base_salary: '70000' })
      );
    });

    it('calls getSummary with company_id query parameter', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ total_structures: 10 });
      await salaryStructureApi.getSummary({ company_id: 1, include_inactive: 'true' });
      expect(spy).toHaveBeenCalledWith(
        expect.stringContaining('/summary/'),
        expect.objectContaining({
          params: expect.objectContaining({ company_id: 1, include_inactive: 'true' }),
        })
      );
    });

    it('calls getEmployees with pagination and structure ID', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ results: [], count: 0 });
      await salaryStructureApi.getEmployees(7, { page: 2, page_size: 15 });
      expect(spy).toHaveBeenCalledWith(
        expect.stringContaining('/7/employees/'),
        expect.objectContaining({ params: { page: 2, page_size: 15 } })
      );
    });

    it('calls assignEmployees with payload', async () => {
      const spy = vi.spyOn(http, 'post').mockResolvedValueOnce({ assigned: true });
      await salaryStructureApi.assignEmployees(7, { employees: ['EMP001', 'EMP002'] });
      expect(spy).toHaveBeenCalledWith(
        expect.stringContaining('/7/assign-employees/'),
        expect.objectContaining({ employees: ['EMP001', 'EMP002'] })
      );
    });

    it('calls removeEmployees with payload', async () => {
      const spy = vi.spyOn(http, 'post').mockResolvedValueOnce({ removed: true });
      await salaryStructureApi.removeEmployees(7, { employees: ['EMP001'] });
      expect(spy).toHaveBeenCalledWith(
        expect.stringContaining('/7/remove-employees/'),
        expect.objectContaining({ employees: ['EMP001'] })
      );
    });

    it('propagates PATCH validation errors directly in update() without retrying PUT', async () => {
      const validationErr = new Error('Base salary outside grade range');
      const patchSpy = vi.spyOn(http, 'patch').mockRejectedValueOnce(validationErr);
      const putSpy = vi.spyOn(http, 'put');
      await expect(salaryStructureApi.update(7, { base_salary: '10' })).rejects.toThrow(
        'Base salary outside grade range'
      );
      expect(patchSpy).toHaveBeenCalledTimes(1);
      expect(putSpy).not.toHaveBeenCalled();
    });

    it('propagates GET details errors directly in getById() without fallback calls', async () => {
      const notFoundErr = new Error('Not found');
      const getSpy = vi.spyOn(http, 'get').mockRejectedValueOnce(notFoundErr);
      await expect(salaryStructureApi.getById(999)).rejects.toThrow('Not found');
      expect(getSpy).toHaveBeenCalledTimes(1);
      expect(getSpy).toHaveBeenCalledWith(
        `${SALARY_STRUCTURE_CONFIG.apiBasePath}/999/details/`,
        { params: {} }
      );
    });
  });

  describe('SalaryStructureComponentsCard Component', () => {
    it('is properly exported as a functional React component', () => {
      expect(SalaryStructureComponentsCard).toBeDefined();
      expect(typeof SalaryStructureComponentsCard).toBe('function');
    });
  });

  describe('Salary Structure Detail Configuration Contract', () => {
    it('defines standard title, subtitle, status, and actions resolvers', () => {
      expect(SALARY_STRUCTURE_DETAILS_CONFIG.actions).toBeDefined();
      expect(Array.isArray(SALARY_STRUCTURE_DETAILS_CONFIG.actions)).toBe(true);

      const mockRecord = {
        id: 10,
        structure_name: 'Lead Architect Structure',
        is_active: true,
        company_details: { name: 'Tanvir Construction' },
        salary_grade_details: { grade_name: 'Grade 7' },
      };

      expect(SALARY_STRUCTURE_DETAILS_CONFIG.title(mockRecord)).toBe('Lead Architect Structure');
      expect(SALARY_STRUCTURE_DETAILS_CONFIG.subtitle(mockRecord)).toContain('Grade: Grade 7');
      expect(SALARY_STRUCTURE_DETAILS_CONFIG.status(mockRecord)).toBe('ACTIVE');
      expect(SALARY_STRUCTURE_DETAILS_CONFIG.status_display(mockRecord)).toBe('Active');

      expect(SALARY_STRUCTURE_CONFIG.guideId).toBe('salary-structures');
      expect(SALARY_STRUCTURE_DETAILS_CONFIG.guideId).toBe('salary-structures/detail');
      const sections = SALARY_STRUCTURE_DETAILS_CONFIG.sections(mockRecord);
      expect(Array.isArray(sections)).toBe(true);
      expect(sections.length).toBeGreaterThan(0);
    });
  });

  describe('Salary Structure Table Configuration Hook', () => {
    it('builds table columns with expected keys and list actions', () => {
      const columns = buildSalaryStructureTableColumns();
      expect(Array.isArray(columns)).toBe(true);
      expect(columns.length).toBeGreaterThanOrEqual(7);

      const colKeys = columns.map((c) => c.key);
      expect(colKeys).toContain('structure_name');
      expect(colKeys).toContain('salary_grade_name');
      expect(colKeys).toContain('salary_type');
      expect(colKeys).toContain('rate_or_base');
      expect(colKeys).toContain('components');
      expect(colKeys).toContain('employees_count');
      expect(colKeys).toContain('is_active');

      expect(SALARY_STRUCTURE_CONFIG.listActions).toBeDefined();
    });
  });

  describe('Assigned Employees Table Configuration (useAssignedEmployeesTableConfig)', () => {
    it('builds table configuration with expected columns, search keys, and row actions', () => {
      const removeHandler = vi.fn();
      const config = buildAssignedEmployeesTableConfig({
        details: { structure_name: 'Senior Dev Structure', base_salary: '95000' },
        isHourly: false,
        onRemoveEmployee: removeHandler,
      });

      expect(config).toBeDefined();
      expect(Array.isArray(config.columns)).toBe(true);
      expect(config.columns.length).toBeGreaterThanOrEqual(5);

      const colKeys = config.columns.map((c) => c.key);
      expect(colKeys).toContain('employee_id');
      expect(colKeys).toContain('employee_name');
      expect(colKeys).toContain('effective_from');
      expect(colKeys).toContain('effective_to');
      expect(colKeys).toContain('assigned_salary');
      expect(colKeys).toContain('status');

      expect(config.searchKeys).toEqual(ASSIGNED_EMPLOYEES_SEARCH_KEYS);
      expect(config.searchPlaceholder).toContain('Search');
      expect(Array.isArray(config.rowActions)).toBe(true);
      expect(config.rowActions.length).toBe(1);
      expect(config.rowActions[0].key).toBe('remove');

      // Test row action click
      config.rowActions[0].onClick({ id: 101, employee_code: 'EMP-0101' });
      expect(removeHandler).toHaveBeenCalledWith({ id: 101, employee_code: 'EMP-0101' });
    });
  });
});
