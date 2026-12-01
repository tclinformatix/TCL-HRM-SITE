import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { SALARY_ALLOWANCE_CONFIG } from '../config/module.config';
import { salaryAllowanceApi } from '../utils/salaryAllowanceApi';
import { salaryAllowanceSchema, editSalaryAllowanceSchema } from '../config/form.config';
import { buildSalaryAllowanceDetailsSections, salaryAllowanceDetailConfig } from '../config/detail.config';

describe('Salary Allowance Type Module (Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Config Contract Test
  testModuleConfig(SALARY_ALLOWANCE_CONFIG);

  describe('Module Configuration Spec', () => {
    it('declares proper headerActions and listActions', () => {
      expect(SALARY_ALLOWANCE_CONFIG.headerActions).toContain('create');
      expect(SALARY_ALLOWANCE_CONFIG.headerActions).toContain('modelHistory');
      expect(SALARY_ALLOWANCE_CONFIG.listActions).toContain('view');
      expect(SALARY_ALLOWANCE_CONFIG.listActions).toContain('edit');
      expect(SALARY_ALLOWANCE_CONFIG.listActions).toContain('history');
      expect(SALARY_ALLOWANCE_CONFIG.listActions).toContain('delete');
    });

    it('declares hasDetailsPage as false for modal-only preview', () => {
      expect(SALARY_ALLOWANCE_CONFIG.hasDetailsPage).toBe(false);
    });

    it('declares filters, guideId, defaultCollapsedFilters, and search config', () => {
      expect(SALARY_ALLOWANCE_CONFIG.defaultCollapsedFilters).toBe(true);
      expect(SALARY_ALLOWANCE_CONFIG.guideId).toBe('salary-allowance-type');
      expect(SALARY_ALLOWANCE_CONFIG.filterKeys).toEqual([
        'calculation_type',
        'is_taxable',
        'is_mandatory',
        'is_active',
      ]);
      expect(SALARY_ALLOWANCE_CONFIG.search.placeholder).toBe('Search by allowance name or code...');
    });
  });

  // 2. Generalized API Contract Test
  testCrudApi(salaryAllowanceApi, {
    basePath: SALARY_ALLOWANCE_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  // 3. Custom API Action Endpoint Contract Tests
  describe('Specific Workflow API Endpoints', () => {
    it('queries model history with params', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue([]);
      await salaryAllowanceApi.getModelHistory({ page: 2 });
      expect(getSpy).toHaveBeenCalledWith(
        `${SALARY_ALLOWANCE_CONFIG.apiBasePath}/model-history/`,
        { params: { page: 2 } }
      );
    });
  });

  // 4. Generalized Zod Schema Validation Test
  testZodSchema(salaryAllowanceSchema, {
    validPayload: {
      company: 1,
      allowance_name: 'Medical Allowance',
      calculation_type: 'FIXED',
      default_amount: 5000,
      is_taxable: true,
      is_mandatory: false,
      is_active: true,
      description: 'Standard medical allowance',
    },
    invalidCases: [
      {
        description: 'missing company selection',
        payload: {
          company: '',
          allowance_name: 'Medical Allowance',
          calculation_type: 'FIXED',
          default_amount: 5000,
        },
        expectedPath: 'company',
        expectedError: 'required',
      },
      {
        description: 'missing allowance name',
        payload: {
          company: 1,
          allowance_name: '',
          calculation_type: 'FIXED',
          default_amount: 5000,
        },
        expectedPath: 'allowance_name',
        expectedError: 'required',
      },
      {
        description: 'negative default amount',
        payload: {
          company: 1,
          allowance_name: 'Medical Allowance',
          calculation_type: 'FIXED',
          default_amount: -100,
        },
        expectedPath: 'default_amount',
        expectedError: 'cannot be negative',
      },
      {
        description: 'percentage exceeds 100%',
        payload: {
          company: 1,
          allowance_name: 'Bonus Allowance',
          calculation_type: 'PERCENTAGE',
          default_amount: 120,
        },
        expectedPath: 'default_amount',
        expectedError: 'cannot exceed 100%',
      },
      {
        description: 'blank default amount is rejected instead of coerced to 0',
        payload: {
          company: 1,
          allowance_name: 'Medical Allowance',
          calculation_type: 'FIXED',
          default_amount: '',
        },
        expectedPath: 'default_amount',
        expectedError: 'valid number',
      },
      {
        description: 'non-numeric default amount emits custom error message',
        payload: {
          company: 1,
          allowance_name: 'Medical Allowance',
          calculation_type: 'FIXED',
          default_amount: 'abc',
        },
        expectedPath: 'default_amount',
        expectedError: 'valid number',
      },
    ],
  });

  // 5. Edit Schema Isolation
  describe('Edit Schema Isolation', () => {
    it('allows edit schema without company selection', () => {
      const validEditPayload = {
        allowance_name: 'Updated Allowance',
        calculation_type: 'FIXED',
        default_amount: 7500,
        is_taxable: false,
      };
      const result = editSalaryAllowanceSchema.safeParse(validEditPayload);
      expect(result.success).toBe(true);
    });

    it('rejects percentage exceeding 100% in edit mode', () => {
      const invalidEditPayload = {
        allowance_name: 'Updated Allowance',
        calculation_type: 'PERCENTAGE',
        default_amount: 150,
      };
      const result = editSalaryAllowanceSchema.safeParse(invalidEditPayload);
      expect(result.success).toBe(false);
      expect(result.error.issues[0].message).toContain('cannot exceed 100%');
    });
  });

  // 6. Details Sections Config Test
  describe('Salary Allowance Details Sections Config', () => {
    it('formats FIXED amount with currency symbol and displays company', () => {
      const mockDetails = {
        id: 1,
        allowance_name: 'House Rent',
        allowance_code: 'ALW-HR-01',
        calculation_type: 'FIXED',
        calculation_type_display: 'Fixed Amount',
        default_amount: '12000.00',
        is_taxable: true,
        is_mandatory: true,
        is_active: true,
        company_details: {
          name: 'TCL Informatix Ltd',
          short_name: 'TCL',
        },
        description: 'House rent assistance',
      };

      const sections = buildSalaryAllowanceDetailsSections(mockDetails);
      expect(sections).toHaveLength(2);
      expect(sections[0].title).toBe('Allowance Specifications');
      expect(sections[1].title).toBe('Description & Guidelines');

      const specFields = sections[0].fields;
      expect(specFields.find((f) => f.label === 'Allowance Name')?.value).toBe('House Rent');
      expect(specFields.find((f) => f.label === 'Allowance Code')?.value).toBe('ALW-HR-01');
      expect(specFields.find((f) => f.label === 'Calculation Type')?.value).toBe('Fixed Amount');
      expect(specFields.find((f) => f.label === 'Default Amount')?.value).toBe('৳12,000.00');
      expect(specFields.find((f) => f.label === 'Associated Company')?.value).toBe('TCL Informatix Ltd (TCL)');
      expect(specFields.find((f) => f.label === 'Associated Company')?.hidden).toBe(false);
      expect(specFields.find((f) => f.label === 'Taxable Allowance')?.value).toBe('Subject to Tax');
      expect(specFields.find((f) => f.label === 'Mandatory Status')?.value).toBe('Mandatory for All');
      expect(specFields.find((f) => f.label === 'Status')?.value).toBe('Active');

      const descField = sections[1].fields[0];
      expect(descField.value).toBe('House rent assistance');
    });

    it('formats PERCENTAGE calculation type and hides company when absent', () => {
      const mockDetails = {
        id: 2,
        allowance_name: 'Special Allowance',
        calculation_type: 'PERCENTAGE',
        default_amount: '20',
        is_taxable: false,
        is_mandatory: false,
        is_active: false,
      };

      const sections = buildSalaryAllowanceDetailsSections(mockDetails);
      const specFields = sections[0].fields;
      expect(specFields.find((f) => f.label === 'Default Amount')?.value).toBe('20%');
      expect(specFields.find((f) => f.label === 'Associated Company')?.hidden).toBe(true);
      expect(specFields.find((f) => f.label === 'Taxable Allowance')?.value).toBe('Non-Taxable');
      expect(specFields.find((f) => f.label === 'Mandatory Status')?.value).toBe('Optional / Discretionary');
      expect(specFields.find((f) => f.label === 'Status')?.value).toBe('Inactive');
    });

    it('hides Associated Company when company data is not present', () => {
      const mockDetails = {
        id: 3,
        allowance_name: 'Tempora molestiae ma',
        allowance_code: 'TEMPORA-MOL-0E831A2E',
        calculation_type: 'FIXED',
        default_amount: '120.00',
        is_taxable: false,
        is_mandatory: false,
        is_active: false,
      };

      const sections = buildSalaryAllowanceDetailsSections(mockDetails);
      const companyField = sections[0].fields.find((f) => f.label === 'Associated Company');
      expect(companyField.hidden).toBe(true);
    });

    it('returns empty array when details is null', () => {
      expect(buildSalaryAllowanceDetailsSections(null)).toEqual([]);
    });

    it('declares valid salaryAllowanceDetailConfig getters', () => {
      const mockRecord = {
        allowance_name: 'Medical Allowance',
        allowance_code: 'ALW-MED-01',
        calculation_type: 'FIXED',
        calculation_type_display: 'Fixed Amount',
        default_amount: 5000,
        is_active: true,
      };
      expect(salaryAllowanceDetailConfig.title(mockRecord)).toBe('Medical Allowance');
      expect(salaryAllowanceDetailConfig.subtitle(mockRecord)).toBe('Code: ALW-MED-01');
      expect(salaryAllowanceDetailConfig.status(mockRecord)).toBe('active');
      expect(salaryAllowanceDetailConfig.stats).toHaveLength(3);
    });
  });
});
