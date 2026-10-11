import { describe, it, expect } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { SALARY_GRADE_CONFIG } from '../config/module.config';
import { salaryGradeApi } from '../utils/salaryGradeApi';
import { salaryGradeSchema, editSalaryGradeSchema } from '../schemas/salaryGradeSchema';
import { buildSalaryGradeDetailsSections } from '../hooks/useSalaryGradeDetailsConfig';

describe('Salary Grade Module (Refactored)', () => {
  // 1. Generalized Config Contract Test
  testModuleConfig(SALARY_GRADE_CONFIG);

  // 2. Generalized API Contract Test
  testCrudApi(salaryGradeApi, {
    basePath: SALARY_GRADE_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete', 'clone'],
  });

  // 3. Generalized Zod Schema Validation Test
  testZodSchema(salaryGradeSchema, {
    validPayload: {
      company: 1,
      grade_name: 'Senior Executive Grade',
      min_salary: 50000,
      max_salary: 80000,
      description: 'Standard pay grade for executives',
      is_active: true,
    },
    invalidCases: [
      {
        description: 'missing company selection',
        payload: {
          company: '',
          grade_name: 'Senior Executive Grade',
          min_salary: 50000,
          max_salary: 80000,
        },
        expectedPath: 'company',
        expectedError: 'required',
      },
      {
        description: 'missing grade name',
        payload: {
          company: 1,
          grade_name: '',
          min_salary: 50000,
          max_salary: 80000,
        },
        expectedPath: 'grade_name',
        expectedError: 'required',
      },
      {
        description: 'max salary less than min salary',
        payload: {
          company: 1,
          grade_name: 'Grade A',
          min_salary: 50000,
          max_salary: 40000,
        },
        expectedPath: 'max_salary',
        expectedError: 'cannot be less than minimum salary',
      },
      {
        description: 'negative min salary',
        payload: {
          company: 1,
          grade_name: 'Grade A',
          min_salary: -100,
          max_salary: 50000,
        },
        expectedPath: 'min_salary',
        expectedError: 'cannot be negative',
      },
    ],
  });

  // 4. Edit Schema Isolation
  describe('Edit Schema Isolation', () => {
    it('allows edit schema without re-specifying company', () => {
      const validEditPayload = {
        grade_name: 'Updated Grade Name',
        min_salary: 60000,
        max_salary: 95000,
        description: 'Updated description',
        is_active: false,
      };
      const result = editSalaryGradeSchema.safeParse(validEditPayload);
      expect(result.success).toBe(true);
    });

    it('validates max salary < min salary even in edit mode', () => {
      const invalidEditPayload = {
        grade_name: 'Updated Grade Name',
        min_salary: 90000,
        max_salary: 80000,
      };
      const result = editSalaryGradeSchema.safeParse(invalidEditPayload);
      expect(result.success).toBe(false);
      expect(result.error.issues[0].message).toContain('cannot be less than minimum salary');
    });
  });

  // 5. Details Sections Config Test
  describe('Salary Grade Details Sections Config', () => {
    it('returns the 2 standard details sections with formatted fields', () => {
      const mockDetails = {
        id: 12,
        grade_name: 'Technical Lead Grade',
        grade_code: 'GR-TECH-01',
        min_salary: '75000.00',
        max_salary: '120000.00',
        is_active: true,
        company_details: {
          name: 'TCL Informatix Ltd',
          short_name: 'TCL',
        },
        description: 'Covers technical architects and leads',
      };

      const sections = buildSalaryGradeDetailsSections(mockDetails);
      expect(sections).toHaveLength(2);
      expect(sections[0].title).toBe('Grade Specifications');
      expect(sections[1].title).toBe('Description & Notes');

      const specFields = sections[0].fields;
      expect(specFields.find((f) => f.label === 'Grade Name')?.value).toBe('Technical Lead Grade');
      expect(specFields.find((f) => f.label === 'Grade Code')?.value).toBe('GR-TECH-01');
      expect(specFields.find((f) => f.label === 'Associated Company')?.value).toBe('TCL Informatix Ltd (TCL)');
      expect(specFields.find((f) => f.label === 'Status')?.value).toBe('Active');

      const descField = sections[1].fields[0];
      expect(descField.value).toBe('Covers technical architects and leads');
    });
  });
});
