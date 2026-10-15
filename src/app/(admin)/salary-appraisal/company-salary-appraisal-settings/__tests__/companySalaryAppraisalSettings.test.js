import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG } from '../config/module.config';
import {
  companySalaryAppraisalSettingsApi,
  getMonthName,
  formatEmployeeFullName,
  MONTH_OPTIONS,
} from '../utils/companySalaryAppraisalSettingsApi';
import {
  salaryAppraisalSettingsSchema,
  editSalaryAppraisalSettingsSchema,
} from '../schemas/salaryAppraisalSettingsSchema';
import { buildCompanySalaryAppraisalSettingsDetailsSections } from '../hooks/useCompanySalaryAppraisalSettingsDetailsConfig';

describe('Company Salary Appraisal Settings Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Module Config Contract Test
  testModuleConfig(COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG);

  // 2. Generalized API Contract Test
  testCrudApi(companySalaryAppraisalSettingsApi, {
    basePath: COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  // 3. Generalized Zod Schema Validation Test
  testZodSchema(salaryAppraisalSettingsSchema, {
    validPayload: {
      company: 1,
      policy: 5.5,
      month: 7,
      date: 1,
      skip_employees: ['TCL10001', 'TCL10002'],
    },
    invalidCases: [
      {
        description: 'missing company',
        payload: {
          company: '',
          policy: 5.5,
          month: 7,
          date: 1,
        },
        expectedPath: 'company',
        expectedError: 'required',
      },
      {
        description: 'missing policy percentage',
        payload: {
          company: 1,
          policy: '',
          month: 7,
          date: 1,
        },
        expectedPath: 'policy',
        expectedError: 'required',
      },
      {
        description: 'negative policy percentage',
        payload: {
          company: 1,
          policy: -2,
          month: 7,
          date: 1,
        },
        expectedPath: 'policy',
        expectedError: 'at least 0%',
      },
      {
        description: 'policy percentage over 100',
        payload: {
          company: 1,
          policy: 105,
          month: 7,
          date: 1,
        },
        expectedPath: 'policy',
        expectedError: 'cannot exceed 100%',
      },
      {
        description: 'invalid month (month 13)',
        payload: {
          company: 1,
          policy: 5.0,
          month: 13,
          date: 1,
        },
        expectedPath: 'month',
        expectedError: 'between 1 and 12',
      },
      {
        description: 'invalid day of month (day 32)',
        payload: {
          company: 1,
          policy: 5.0,
          month: 7,
          date: 32,
        },
        expectedPath: 'date',
        expectedError: 'between 1 and 31',
      },
    ],
  });

  // 4. Edit Schema Verification
  describe('editSalaryAppraisalSettingsSchema', () => {
    it('accepts payload without company since company is immutable on edit', () => {
      const res = editSalaryAppraisalSettingsSchema.safeParse({
        policy: 7.25,
        month: 12,
        date: 15,
        skip_employees: ['TCL10001'],
      });
      expect(res.success).toBe(true);
    });
  });

  // 5. Month & Employee Helpers
  describe('Utility Functions', () => {
    it('correctly maps month numbers to labels', () => {
      expect(getMonthName(1)).toBe('January');
      expect(getMonthName(7)).toBe('July');
      expect(getMonthName(12)).toBe('December');
      expect(getMonthName(null)).toBe('—');
      expect(getMonthName(undefined)).toBe('—');
      expect(getMonthName(99)).toBe('Month 99');
    });

    it('formats employee full names with fallbacks', () => {
      expect(
        formatEmployeeFullName({
          employee_first_name: 'John',
          employee_middle_name: 'M.',
          employee_last_name: 'Doe',
        })
      ).toBe('John M. Doe');

      expect(
        formatEmployeeFullName({
          employee_full_name: 'Jane Smith',
        })
      ).toBe('Jane Smith');

      expect(
        formatEmployeeFullName({
          employee_id: 'EMP001',
        })
      ).toBe('EMP001');

      expect(formatEmployeeFullName(null)).toBe('');
    });
  });

  // 6. Details Section Builder
  describe('Details Section Builder', () => {
    it('correctly builds details sections from raw record', () => {
      const sections = buildCompanySalaryAppraisalSettingsDetailsSections({
        id: 1,
        company: 1,
        company_details: { id: 1, name: 'Tech Corp Limited' },
        policy: '5.00',
        month: 7,
        date: 1,
        skip_employees: ['1', '2'],
        skip_employees_details: [{ employee_id: '1', employee_full_name: 'Emp 1' }, { employee_id: '2', employee_full_name: 'Emp 2' }],
      });

      expect(sections).toHaveLength(1);
      const overview = sections[0];
      expect(overview.title).toBe('Appraisal Policy & Schedule');
      expect(overview.fields).toHaveLength(3);

      const companyField = overview.fields.find((f) => f.label === 'Company');
      expect(companyField.value).toBe('Tech Corp Limited');

      const policyField = overview.fields.find((f) => f.label === 'Appraisal Policy');
      expect(policyField.value).toBe('5.00%');

      const scheduleField = overview.fields.find((f) => f.label === 'Execution Schedule');
      expect(scheduleField.value).toBe('Day 1 of July');
    });
  });

  // 7. Custom API Methods Verification
  describe('Custom API Methods', () => {
    it('calls getUtils with resolved query parameters', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ companies: [] });

      await companySalaryAppraisalSettingsApi.getUtils({
        companyId: 10,
        page: 2,
        search: 'Alice',
      });

      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/company-salary-appraisal-settings/utils/',
        {
          params: {
            company_id: 10,
            employees_page: 2,
            employee_search: 'Alice',
          },
        }
      );
    });

    it('calls update with numeric and string formatted payload', async () => {
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValueOnce({ success: true });

      await companySalaryAppraisalSettingsApi.update(5, {
        policy: '8.50',
        date: 10,
        month: 3,
        skip_employees: ['EMP01'],
      });

      expect(patchSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/company-salary-appraisal-settings/5/update/',
        {
          policy: '8.50',
          date: 10,
          month: 3,
          skip_employees: ['EMP01'],
        }
      );
    });

    it('queries employee utils with company_id and paginates properly', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({
        employees: {
          count: 1,
          next: null,
          results: [
            {
              employee_id: 'TCL99999',
              employee_first_name: 'John',
              employee_last_name: 'Doe',
              employee_department__name: 'Engineering',
              employee_designation__title: 'Lead Architect',
            },
          ],
        },
      });

      const res = await companySalaryAppraisalSettingsApi.getUtils({
        employee: 'true',
        company_id: 1,
        employees_page: 1,
      });

      expect(getSpy).toHaveBeenCalledWith(
        '/api/salary_appraisal/company-salary-appraisal-settings/utils/',
        {
          params: {
            employee: 'true',
            company_id: 1,
            employees_page: 1,
          },
        }
      );
      expect(res.employees.results).toHaveLength(1);
      expect(res.employees.results[0].employee_id).toBe('TCL99999');
    });
  });

  // 6. Add Exempt Employees Form Config Contract Test
  describe('addExemptEmployeesFormConfig', () => {
    it('adheres to form config contract and merges exemptions cleanly', async () => {
      const { addExemptEmployeesFormConfig } = await import('../config/form.config');
      expect(addExemptEmployeesFormConfig).toBeDefined();
      expect(addExemptEmployeesFormConfig.modelName).toBe('Exempt Employees');
      expect(typeof addExemptEmployeesFormConfig.transformSubmit).toBe('function');
      expect(typeof addExemptEmployeesFormConfig.beforeFields).toBe('function');

      // Test transformSubmit
      const record = {
        id: 42,
        policy: '8.00',
        date: 10,
        month: 5,
        skip_employees: ['TCL10001', 'TCL10002'],
      };
      const data = {
        new_skip_employees: ['TCL10003', 'TCL10001'], // Duplicate TCL10001 should dedupe
      };

      const result = addExemptEmployeesFormConfig.transformSubmit(data, { record });
      expect(result).toEqual({
        policy: '8.00',
        date: 10,
        month: 5,
        skip_employees: ['TCL10001', 'TCL10002', 'TCL10003'],
      });

      // Test submitDisabled
      expect(addExemptEmployeesFormConfig.submitDisabled({ new_skip_employees: [] })).toBe(true);
      expect(addExemptEmployeesFormConfig.submitDisabled({ new_skip_employees: ['TCL10003'] })).toBe(false);
    });
  });

  // 7. useExemptEmployeesTableConfig Contract Test
  describe('useExemptEmployeesTableConfig', () => {
    it('provides standard columns, searchKeys, placeholder, and handles onRemove', async () => {
      const { useExemptEmployeesTableConfig } = await import('../hooks/useExemptEmployeesTableConfig');
      const onRemoveMock = vi.fn();

      let configWithAction;
      function TestHookWithAction() {
        configWithAction = useExemptEmployeesTableConfig({ onRemove: onRemoveMock });
        return null;
      }
      renderToStaticMarkup(<TestHookWithAction />);

      expect(configWithAction.columns).toHaveLength(3);
      expect(configWithAction.columns.map((c) => c.key)).toEqual([
        'employee_id',
        'employee_full_name',
        'status',
      ]);
      expect(configWithAction.searchKeys).toEqual(['employee_id', 'employee_full_name']);
      expect(configWithAction.searchPlaceholder).toBe('Filter exempt employees...');
      expect(configWithAction.rowActions).toHaveLength(1);
      expect(configWithAction.rowActions[0].key).toBe('delete');

      // Test row action click
      const testRow = { employee_id: 'EMP100', employee_full_name: 'Test Employee' };
      configWithAction.rowActions[0].onClick(testRow);
      expect(onRemoveMock).toHaveBeenCalledWith(testRow);

      // Test status column render with StatusBadge
      const statusCol = configWithAction.columns.find((c) => c.key === 'status');
      expect(statusCol).toBeDefined();
      const renderedStatus = renderToStaticMarkup(statusCol.render());
      expect(renderedStatus).toContain('Exempted');
      expect(renderedStatus).toContain('badge-soft-warning');

      // Test config without onRemove
      let configWithoutAction;
      function TestHookWithoutAction() {
        configWithoutAction = useExemptEmployeesTableConfig();
        return null;
      }
      renderToStaticMarkup(<TestHookWithoutAction />);
      expect(configWithoutAction.rowActions).toEqual([]);
    });
  });

  // 8. detail.config.js Declarative Sections Contract Test
  describe('detail.config.js', () => {
    it('declares Appraisal Policy & Schedule as collapsible', async () => {
      const { detailConfig } = await import('../config/detail.config');
      const mockRecord = {
        id: 3,
        company: 1,
        company_details: { id: 1, name: 'Tanvir Constructions Limited' },
        policy: '7.00',
        date: 1,
        month: 3,
        skip_employees: ['TCL88888', 'TCL60157'],
        skip_employees_details: [
          { employee_id: 'TCL88888', employee_full_name: 'Bilkis Ahmed' },
          { employee_id: 'TCL60157', employee_full_name: 'Shumon Ali' },
        ],
      };

      const sections = detailConfig.sections(mockRecord);
      expect(sections).toHaveLength(1);
      expect(sections[0].title).toBe('Appraisal Policy & Schedule');
      expect(sections[0].collapsible).toBe(true);
      expect(sections[0].defaultCollapsed).toBe(false);
    });
  });

  // 9. form.config.js Edit Mode & Exemption Handling Contract Test
  describe('companySalaryAppraisalSettingsFormConfig', () => {
    it('properly resolves initialSelectedItems and preserves updated skip_employees on edit', async () => {
      const { formConfig } = await import('../config/form.config');
      const mockRecord = {
        id: 3,
        company: 1,
        policy: '7.00',
        date: 1,
        month: 3,
        skip_employees: ['TCL88888', 'TCL60157'],
        skip_employees_details: [
          { employee_id: 'TCL88888', employee_full_name: 'Bilkis Ahmed' },
          { employee_id: 'TCL60157', employee_full_name: 'Shumon Ali' },
        ],
      };

      const skipField = formConfig.fields.find((f) => f.name === 'skip_employees');
      expect(skipField).toBeDefined();
      expect(typeof skipField.initialSelectedItems).toBe('function');

      const initialItems = skipField.initialSelectedItems(mockRecord);
      expect(initialItems[0]).toEqual({
        id: 'TCL88888',
        employee_id: 'TCL88888',
        employee_full_name: 'Bilkis Ahmed',
        name: 'Bilkis Ahmed (TCL88888)',
      });

      // Verify transformSubmit preserves updated skip_employees
      const updatedSubmit = formConfig.transformSubmit(
        {
          policy: '7.50',
          date: 15,
          month: 4,
          skip_employees: ['TCL60157'],
        },
        { isEdit: true, record: mockRecord }
      );

      expect(updatedSubmit).toEqual({
        policy: '7.50',
        date: 15,
        month: 4,
        skip_employees: ['TCL60157'],
      });
    });
  });

  // 10. Dedicated Modals Architecture Tests
  describe('Dedicated Modals Contract', () => {
    it('exports all dedicated modals as React functional components', async () => {
      const { default: CreateModal } = await import(
        '../modals/CreateSalaryAppraisalSettingsModal'
      );
      const { default: EditModal } = await import(
        '../modals/EditSalaryAppraisalSettingsModal'
      );
      const { default: AddExemptModal } = await import(
        '../modals/AddExemptEmployeesModal'
      );

      expect(typeof CreateModal).toBe('function');
      expect(typeof EditModal).toBe('function');
      expect(typeof AddExemptModal).toBe('function');
    });
  });
});


