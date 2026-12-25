import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { SALARY_GRADE_CONFIG } from '../config/module.config';
import { salaryGradeApi } from '../utils/salaryGradeApi';
import { salaryGradeSchema, editSalaryGradeSchema } from '../config/form.config';
import { buildSalaryGradeDetailsSections, salaryGradeDetailConfig } from '../config/detail.config';

describe('Salary Grade Module (Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Config Contract Test
  testModuleConfig(SALARY_GRADE_CONFIG);

  describe('Module Configuration Spec', () => {
    it('declares proper headerActions and listActions', () => {
      expect(SALARY_GRADE_CONFIG.headerActions).toContain('create');
      expect(SALARY_GRADE_CONFIG.headerActions).toContain('modelHistory');
      expect(SALARY_GRADE_CONFIG.listActions).toContain('view');
      expect(SALARY_GRADE_CONFIG.listActions).toContain('edit');
      expect(SALARY_GRADE_CONFIG.listActions).toContain('clone');
      expect(SALARY_GRADE_CONFIG.listActions).toContain('history');
      expect(SALARY_GRADE_CONFIG.listActions).toContain('delete');
    });

    it('declares hasDetailsPage as false for modal-only preview', () => {
      expect(SALARY_GRADE_CONFIG.hasDetailsPage).toBe(false);
    });

    it('declares filters, guideId, and search config', () => {
      expect(SALARY_GRADE_CONFIG.filterKeys).toEqual(['is_active']);
      expect(SALARY_GRADE_CONFIG.search.placeholder).toBe('Search by grade name or grade code...');
      expect(SALARY_GRADE_CONFIG.guideId).toBe('salary-grade');
    });
  });

  // 2. Generalized API Contract Test
  testCrudApi(salaryGradeApi, {
    basePath: SALARY_GRADE_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete', 'clone'],
  });

  // 3. Custom API Action Endpoint Contract Tests
  describe('Specific Workflow API Endpoints', () => {
    it('clones salary grade record via POST /clone/', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ id: 101, grade_name: 'Grade A (Copy)' });
      const res = await salaryGradeApi.clone(5);
      expect(postSpy).toHaveBeenCalledWith(
        `${SALARY_GRADE_CONFIG.apiBasePath}/5/clone/`,
        {}
      );
      expect(res).toEqual({ id: 101, grade_name: 'Grade A (Copy)' });
    });

    it('queries model history with params', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue([]);
      await salaryGradeApi.getModelHistory({ page: 2 });
      expect(getSpy).toHaveBeenCalledWith(
        `${SALARY_GRADE_CONFIG.apiBasePath}/model-history/`,
        { params: { page: 2 } }
      );
    });
  });

  // 4. Generalized Zod Schema Validation Test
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
      {
        description: 'blank min salary is rejected instead of coerced to 0',
        payload: {
          company: 1,
          grade_name: 'Grade A',
          min_salary: '',
          max_salary: 50000,
        },
        expectedPath: 'min_salary',
        expectedError: 'valid number',
      },
      {
        description: 'non-numeric max salary emits custom error message',
        payload: {
          company: 1,
          grade_name: 'Grade A',
          min_salary: 10000,
          max_salary: 'not-a-number',
        },
        expectedPath: 'max_salary',
        expectedError: 'valid number',
      },
    ],
  });

  // 5. Edit Schema Isolation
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
    });
  });

  // 6. Details Section Structure Builder Test
  describe('buildSalaryGradeDetailsSections', () => {
    it('builds canonical 2 sections with correct field mappings', () => {
      const mockDetails = {
        id: 7,
        grade_name: 'Executive Grade 3',
        grade_code: 'GRD-003',
        company_details: { name: 'Acme Corp', short_name: 'ACM' },
        min_salary: '45000.00',
        max_salary: '75000.00',
        is_active: true,
        description: 'Mid-level management grade',
      };

      const sections = buildSalaryGradeDetailsSections(mockDetails);
      expect(sections).toHaveLength(2);

      expect(sections[0].title).toBe('Grade Specifications');
      expect(sections[0].fields.find((f) => f.label === 'Grade Name').value).toBe('Executive Grade 3');
      expect(sections[0].fields.find((f) => f.label === 'Grade Code').value).toBe('GRD-003');
      expect(sections[0].fields.find((f) => f.label === 'Associated Company').value).toBe('Acme Corp (ACM)');
      expect(sections[0].fields.find((f) => f.label === 'Status').value).toBe('Active');

      expect(sections[1].title).toBe('Description & Notes');
      expect(sections[1].fields.find((f) => f.label === 'Description').value).toBe('Mid-level management grade');
    });

    it('returns empty array when details is null', () => {
      expect(buildSalaryGradeDetailsSections(null)).toEqual([]);
    });

    it('declares valid salaryGradeDetailConfig getters', () => {
      const mockRecord = {
        grade_name: 'Grade B',
        grade_code: 'GRD-002',
        is_active: true,
        min_salary: 30000,
        max_salary: 50000,
      };
      expect(salaryGradeDetailConfig.title(mockRecord)).toBe('Grade B');
      expect(salaryGradeDetailConfig.subtitle(mockRecord)).toBe('Grade Code: GRD-002');
      expect(salaryGradeDetailConfig.status(mockRecord)).toBe('active');
      expect(salaryGradeDetailConfig.stats).toHaveLength(3);
    });
  });
});
