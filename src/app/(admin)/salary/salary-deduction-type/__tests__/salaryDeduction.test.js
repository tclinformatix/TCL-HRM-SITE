import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { SALARY_DEDUCTION_CONFIG } from '../config/module.config';
import { salaryDeductionApi } from '../utils/salaryDeductionApi';
import { salaryDeductionSchema, editSalaryDeductionSchema } from '../config/form.config';
import { buildSalaryDeductionDetailsSections, salaryDeductionDetailConfig } from '../config/detail.config';

describe('Salary Deduction Type Module (Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Config Contract Test
  testModuleConfig(SALARY_DEDUCTION_CONFIG);

  describe('Module Configuration Spec', () => {
    it('declares proper headerActions and listActions', () => {
      expect(SALARY_DEDUCTION_CONFIG.headerActions).toContain('create');
      expect(SALARY_DEDUCTION_CONFIG.headerActions).toContain('modelHistory');
      expect(SALARY_DEDUCTION_CONFIG.listActions).toContain('view');
      expect(SALARY_DEDUCTION_CONFIG.listActions).toContain('edit');
      expect(SALARY_DEDUCTION_CONFIG.listActions).toContain('history');
      expect(SALARY_DEDUCTION_CONFIG.listActions).toContain('delete');
    });

    it('declares hasDetailsPage as false for modal-only preview', () => {
      expect(SALARY_DEDUCTION_CONFIG.hasDetailsPage).toBe(false);
    });

    it('declares filters, guideId, defaultCollapsedFilters, and search config', () => {
      expect(SALARY_DEDUCTION_CONFIG.defaultCollapsedFilters).toBe(true);
      expect(SALARY_DEDUCTION_CONFIG.guideId).toBe('salary-deduction-type');
      expect(SALARY_DEDUCTION_CONFIG.filterKeys).toEqual([
        'category',
        'calculation_type',
        'is_mandatory',
        'is_active',
      ]);
      expect(SALARY_DEDUCTION_CONFIG.search.placeholder).toBe('Search by deduction name or code...');
    });
  });

  // 2. Generalized API Contract Test
  testCrudApi(salaryDeductionApi, {
    basePath: SALARY_DEDUCTION_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  // 3. Custom API Action Endpoint Contract Tests
  describe('Specific Workflow API Endpoints', () => {
    it('queries model history with params', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue([]);
      await salaryDeductionApi.getModelHistory({ page: 2 });
      expect(getSpy).toHaveBeenCalledWith(
        `${SALARY_DEDUCTION_CONFIG.apiBasePath}/model-history/`,
        { params: { page: 2 } }
      );
    });
  });

  // 4. Generalized Zod Schema Validation Test
  testZodSchema(salaryDeductionSchema, {
    validPayload: {
      company: 1,
      deduction_name: 'Provident Fund',
      category: 'STATUTORY',
      calculation_type: 'FIXED',
      default_amount: 3000,
      max_deduction_amount: 10000,
      is_mandatory: true,
      is_active: true,
      description: 'Employee provident fund deduction',
    },
    invalidCases: [
      {
        description: 'missing company selection',
        payload: {
          company: '',
          deduction_name: 'Provident Fund',
          category: 'STATUTORY',
          calculation_type: 'FIXED',
          default_amount: 3000,
        },
        expectedPath: 'company',
        expectedError: 'required',
      },
      {
        description: 'missing deduction name',
        payload: {
          company: 1,
          deduction_name: '',
          category: 'STATUTORY',
          calculation_type: 'FIXED',
          default_amount: 3000,
        },
        expectedPath: 'deduction_name',
        expectedError: 'required',
      },
      {
        description: 'invalid category',
        payload: {
          company: 1,
          deduction_name: 'Provident Fund',
          category: 'INVALID_CATEGORY',
          calculation_type: 'FIXED',
          default_amount: 3000,
        },
        expectedPath: 'category',
        expectedError: 'category',
      },
      {
        description: 'negative default amount',
        payload: {
          company: 1,
          deduction_name: 'Provident Fund',
          category: 'STATUTORY',
          calculation_type: 'FIXED',
          default_amount: -50,
        },
        expectedPath: 'default_amount',
        expectedError: 'cannot be negative',
      },
      {
        description: 'percentage exceeds 100%',
        payload: {
          company: 1,
          deduction_name: 'Tax Deduction',
          category: 'TAX',
          calculation_type: 'PERCENTAGE',
          default_amount: 105,
        },
        expectedPath: 'default_amount',
        expectedError: 'cannot exceed 100%',
      },
      {
        description: 'blank default amount is rejected instead of coerced to 0',
        payload: {
          company: 1,
          deduction_name: 'Provident Fund',
          category: 'STATUTORY',
          calculation_type: 'FIXED',
          default_amount: '',
        },
        expectedPath: 'default_amount',
        expectedError: 'valid number',
      },
      {
        description: 'non-numeric max deduction cap emits custom error message',
        payload: {
          company: 1,
          deduction_name: 'Provident Fund',
          category: 'STATUTORY',
          calculation_type: 'FIXED',
          default_amount: 1000,
          max_deduction_amount: 'abc',
        },
        expectedPath: 'max_deduction_amount',
        expectedError: 'valid number',
      },
    ],
  });

  // 5. Edit Schema Isolation
  describe('Edit Schema Isolation', () => {
    it('allows edit schema without company selection', () => {
      const validEditPayload = {
        deduction_name: 'Updated Deduction',
        category: 'INSURANCE',
        calculation_type: 'FIXED',
        default_amount: 2500,
        max_deduction_amount: 5000,
      };
      const result = editSalaryDeductionSchema.safeParse(validEditPayload);
      expect(result.success).toBe(true);
    });

    it('normalizes empty max_deduction_amount to null instead of 0 in create and edit schemas', () => {
      const createEmpty = salaryDeductionSchema.safeParse({
        company: 1,
        deduction_name: 'Uncapped Deduction',
        category: 'VOLUNTARY',
        calculation_type: 'FIXED',
        default_amount: 500,
        max_deduction_amount: '',
      });
      expect(createEmpty.success).toBe(true);
      expect(createEmpty.data.max_deduction_amount).toBeNull();

      const editEmpty = editSalaryDeductionSchema.safeParse({
        deduction_name: 'Uncapped Deduction',
        category: 'VOLUNTARY',
        calculation_type: 'FIXED',
        default_amount: 500,
        max_deduction_amount: '   ',
      });
      expect(editEmpty.success).toBe(true);
      expect(editEmpty.data.max_deduction_amount).toBeNull();

      const explicitZero = salaryDeductionSchema.safeParse({
        company: 1,
        deduction_name: 'Zero Cap Deduction',
        category: 'VOLUNTARY',
        calculation_type: 'FIXED',
        default_amount: 0,
        max_deduction_amount: '0',
      });
      expect(explicitZero.success).toBe(true);
      expect(explicitZero.data.max_deduction_amount).toBe(0);

      const omitted = editSalaryDeductionSchema.safeParse({
        deduction_name: 'Omitted Cap Deduction',
        category: 'VOLUNTARY',
        calculation_type: 'FIXED',
        default_amount: 500,
      });
      expect(omitted.success).toBe(true);
      expect(omitted.data.max_deduction_amount).toBeUndefined();
    });

    it('rejects percentage exceeding 100% in edit mode', () => {
      const invalidEditPayload = {
        deduction_name: 'Updated Deduction',
        category: 'TAX',
        calculation_type: 'PERCENTAGE',
        default_amount: 110,
      };
      const result = editSalaryDeductionSchema.safeParse(invalidEditPayload);
      expect(result.success).toBe(false);
      expect(result.error.issues[0].message).toContain('cannot exceed 100%');
    });
  });

  // 6. Details Sections Config Test
  describe('Salary Deduction Details Sections Config', () => {
    it('formats FIXED amount with currency and cap correctly, displaying company', () => {
      const mockDetails = {
        id: 1,
        deduction_name: 'Health Insurance',
        deduction_code: 'DED-HLTH-01',
        category: 'INSURANCE',
        category_display: 'Insurance',
        calculation_type: 'FIXED',
        calculation_type_display: 'Fixed Amount',
        default_amount: '2500.00',
        max_deduction_amount: '5000.00',
        is_mandatory: false,
        is_active: true,
        company_details: {
          name: 'TCL Informatix Ltd',
          short_name: 'TCL',
        },
        description: 'Health insurance contribution',
      };

      const sections = buildSalaryDeductionDetailsSections(mockDetails);
      expect(sections).toHaveLength(2);
      expect(sections[0].title).toBe('Deduction Specifications');
      expect(sections[1].title).toBe('Description & Guidelines');

      const specFields = sections[0].fields;
      expect(specFields.find((f) => f.label === 'Deduction Name')?.value).toBe('Health Insurance');
      expect(specFields.find((f) => f.label === 'Deduction Code')?.value).toBe('DED-HLTH-01');
      expect(specFields.find((f) => f.label === 'Category')?.value).toBe('Insurance');
      expect(specFields.find((f) => f.label === 'Default Deduction')?.value).toBe('৳2,500.00');
      expect(specFields.find((f) => f.label === 'Maximum Cap')?.value).toBe('৳5,000.00');
      expect(specFields.find((f) => f.label === 'Associated Company')?.value).toBe('TCL Informatix Ltd (TCL)');
      expect(specFields.find((f) => f.label === 'Associated Company')?.hidden).toBe(false);
      expect(specFields.find((f) => f.label === 'Mandatory Status')?.value).toBe('Optional / Discretionary');
      expect(specFields.find((f) => f.label === 'Status')?.value).toBe('Active');

      const descField = sections[1].fields[0];
      expect(descField.value).toBe('Health insurance contribution');
    });

    it('formats PERCENTAGE calculation type with percentage sign and hides company when absent', () => {
      const mockDetails = {
        id: 2,
        deduction_name: 'Tax Deduction',
        category: 'TAX',
        calculation_type: 'PERCENTAGE',
        default_amount: '10',
        max_deduction_amount: null,
        is_mandatory: true,
        is_active: false,
      };

      const sections = buildSalaryDeductionDetailsSections(mockDetails);
      const specFields = sections[0].fields;
      expect(specFields.find((f) => f.label === 'Default Deduction')?.value).toBe('10%');
      expect(specFields.find((f) => f.label === 'Maximum Cap')?.value).toBe('No cap specified');
      expect(specFields.find((f) => f.label === 'Associated Company')?.hidden).toBe(true);
      expect(specFields.find((f) => f.label === 'Mandatory Status')?.value).toBe('Mandatory for All');
      expect(specFields.find((f) => f.label === 'Status')?.value).toBe('Inactive');
    });

    it('hides Associated Company when company data is not present', () => {
      const mockDetails = {
        id: 3,
        deduction_name: 'Special Deduction',
        deduction_code: 'DED-SPEC-01',
        category: 'OTHER',
        calculation_type: 'FIXED',
        default_amount: '500.00',
        is_mandatory: false,
        is_active: true,
      };

      const sections = buildSalaryDeductionDetailsSections(mockDetails);
      const companyField = sections[0].fields.find((f) => f.label === 'Associated Company');
      expect(companyField.hidden).toBe(true);
    });

    it('returns empty array when details is null', () => {
      expect(buildSalaryDeductionDetailsSections(null)).toEqual([]);
    });

    it('declares valid salaryDeductionDetailConfig getters', () => {
      const mockRecord = {
        deduction_name: 'Provident Fund',
        deduction_code: 'PF-001',
        is_active: true,
        calculation_type: 'PERCENTAGE',
        calculation_type_display: 'Percentage of Gross Salary',
        default_amount: 10,
        is_mandatory: true,
      };
      expect(salaryDeductionDetailConfig.title(mockRecord)).toBe('Provident Fund');
      expect(salaryDeductionDetailConfig.subtitle(mockRecord)).toBe('Code: PF-001');
      expect(salaryDeductionDetailConfig.subtitle({})).toBeNull();
      expect(salaryDeductionDetailConfig.status(mockRecord)).toBe('active');
      expect(salaryDeductionDetailConfig.stats).toHaveLength(3);
      expect(salaryDeductionDetailConfig.stats[0].icon).toBe('solar:calculator-broken');
      expect(salaryDeductionDetailConfig.stats[0].variant).toBe('info');
      expect(salaryDeductionDetailConfig.stats[1].icon).toBe('solar:dollar-broken');
      expect(salaryDeductionDetailConfig.stats[1].variant).toBe('danger');
      expect(salaryDeductionDetailConfig.stats[2].icon).toBe('solar:check-circle-broken');
      expect(typeof salaryDeductionDetailConfig.buildSections).toBe('function');
    });
  });
});
