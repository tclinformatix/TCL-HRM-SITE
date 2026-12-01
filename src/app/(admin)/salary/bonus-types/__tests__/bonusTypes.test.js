import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { BONUS_TYPES_CONFIG } from '../config/module.config';
import { bonusTypesApi } from '../utils/bonusTypesApi';
import { bonusTypeSchema, editBonusTypeSchema } from '../config/form.config';
import { buildBonusTypeDetailsSections, bonusTypeDetailConfig } from '../config/detail.config';

describe('Bonus Types Module (Refactored Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Config Contract Test
  testModuleConfig(BONUS_TYPES_CONFIG);

  describe('Module Configuration Spec', () => {
    it('declares proper headerActions and listActions', () => {
      expect(BONUS_TYPES_CONFIG.headerActions).toContain('create');
      expect(BONUS_TYPES_CONFIG.headerActions).toContain('modelHistory');
      expect(BONUS_TYPES_CONFIG.listActions).toContain('view');
      expect(BONUS_TYPES_CONFIG.listActions).toContain('edit');
      expect(BONUS_TYPES_CONFIG.listActions).toContain('history');
      expect(BONUS_TYPES_CONFIG.listActions).toContain('delete');
    });

    it('declares hasDetailsPage as false for modal-only preview', () => {
      expect(BONUS_TYPES_CONFIG.hasDetailsPage).toBe(false);
    });

    it('declares filters, guideId, defaultCollapsedFilters, and search config', () => {
      expect(BONUS_TYPES_CONFIG.defaultCollapsedFilters).toBe(true);
      expect(BONUS_TYPES_CONFIG.guideId).toBe('bonus-types');
      expect(BONUS_TYPES_CONFIG.filterKeys).toEqual([
        'calculation_type',
        'is_taxable',
        'is_recurring',
        'is_active',
      ]);
      expect(BONUS_TYPES_CONFIG.search.placeholder).toBe('Search by bonus name or code...');
    });
  });

  // 2. Generalized API Contract Test
  testCrudApi(bonusTypesApi, {
    basePath: BONUS_TYPES_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  // 3. Custom API Action Endpoint Contract Tests
  describe('Specific Workflow API Endpoints', () => {
    it('queries model history with params', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue([]);
      await bonusTypesApi.getModelHistory({ page: 2 });
      expect(getSpy).toHaveBeenCalledWith(
        `${BONUS_TYPES_CONFIG.apiBasePath}/model-history/`,
        { params: { page: 2 } }
      );
    });
  });

  // 3. Generalized Zod Schema Validation Test
  testZodSchema(bonusTypeSchema, {
    validPayload: {
      company: 1,
      bonus_name: 'Festival Bonus',
      calculation_type: 'FIXED',
      default_amount: 15000,
      percentage: null,
      is_taxable: true,
      is_recurring: false,
      is_active: true,
      description: 'Eid ul Fitr festival bonus',
    },
    invalidCases: [
      {
        description: 'missing company selection',
        payload: {
          company: '',
          bonus_name: 'Festival Bonus',
          calculation_type: 'FIXED',
          default_amount: 15000,
        },
        expectedPath: 'company',
        expectedError: 'required',
      },
      {
        description: 'missing bonus name',
        payload: {
          company: 1,
          bonus_name: '',
          calculation_type: 'FIXED',
          default_amount: 15000,
        },
        expectedPath: 'bonus_name',
        expectedError: 'required',
      },
      {
        description: 'invalid calculation type',
        payload: {
          company: 1,
          bonus_name: 'Festival Bonus',
          calculation_type: 'INVALID_CALC_TYPE',
          default_amount: 15000,
        },
        expectedPath: 'calculation_type',
        expectedError: 'calculation type',
      },
      {
        description: 'missing amount for FIXED calculation',
        payload: {
          company: 1,
          bonus_name: 'Festival Bonus',
          calculation_type: 'FIXED',
          default_amount: '',
        },
        expectedPath: 'default_amount',
        expectedError: 'required for fixed bonus',
      },
      {
        description: 'missing percentage for PERCENTAGE calculation',
        payload: {
          company: 1,
          bonus_name: 'Performance Bonus',
          calculation_type: 'PERCENTAGE',
          percentage: '',
        },
        expectedPath: 'percentage',
        expectedError: 'required for percentage calculation',
      },
      {
        description: 'percentage exceeds 100%',
        payload: {
          company: 1,
          bonus_name: 'Performance Bonus',
          calculation_type: 'PERCENTAGE',
          percentage: 150,
        },
        expectedPath: 'percentage',
        expectedError: 'cannot exceed 100%',
      },
      {
        description: 'non-numeric default amount emits custom error message',
        payload: {
          company: 1,
          bonus_name: 'Festival Bonus',
          calculation_type: 'FIXED',
          default_amount: 'invalid',
        },
        expectedPath: 'default_amount',
        expectedError: 'valid number',
      },
      {
        description: 'non-numeric percentage emits custom error message',
        payload: {
          company: 1,
          bonus_name: 'Performance Bonus',
          calculation_type: 'PERCENTAGE',
          percentage: 'invalid',
        },
        expectedPath: 'percentage',
        expectedError: 'valid number',
      },
    ],
  });

  // 4. Edit Schema Isolation
  describe('Edit Schema Isolation', () => {
    it('allows edit schema without company selection', () => {
      const validEditPayload = {
        bonus_name: 'Updated Bonus',
        calculation_type: 'FIXED',
        default_amount: 20000,
        is_taxable: false,
        is_recurring: true,
      };
      const result = editBonusTypeSchema.safeParse(validEditPayload);
      expect(result.success).toBe(true);
    });

    it('rejects percentage exceeding 100% in edit mode', () => {
      const invalidEditPayload = {
        bonus_name: 'Updated Bonus',
        calculation_type: 'PERCENTAGE',
        percentage: 110,
      };
      const result = editBonusTypeSchema.safeParse(invalidEditPayload);
      expect(result.success).toBe(false);
      expect(result.error.issues[0].message).toContain('cannot exceed 100%');
    });
  });

  // 5. Details Sections Config Test
  describe('Bonus Type Details Sections Config', () => {
    it('formats FIXED amount with currency correctly', () => {
      const mockDetails = {
        id: 1,
        bonus_name: 'Festival Bonus',
        bonus_code: 'BNS-FEST-01',
        calculation_type: 'FIXED',
        calculation_type_display: 'Fixed Amount',
        default_amount: '15000.00',
        amount_display: '15,000.00',
        is_taxable: true,
        is_recurring: false,
        is_active: true,
        company_details: {
          name: 'TCL Informatix Ltd',
          short_name: 'TCL',
        },
        description: 'Annual Eid bonus',
      };

      const sections = buildBonusTypeDetailsSections(mockDetails);
      expect(sections).toHaveLength(2);
      expect(sections[0].title).toBe('Bonus Specifications');
      expect(sections[1].title).toBe('Description & Policy Notes');

      const specFields = sections[0].fields;
      expect(specFields.find((f) => f.label === 'Bonus Name')?.value).toBe('Festival Bonus');
      expect(specFields.find((f) => f.label === 'Bonus Code')?.value).toBe('BNS-FEST-01');
      expect(specFields.find((f) => f.label === 'Bonus Code')?.hidden).toBe(false);
      expect(specFields.find((f) => f.label === 'Calculation Type')?.value).toBe('Fixed Amount');
      expect(specFields.find((f) => f.label === 'Benefit Value / Rate')?.value).toBe('৳15,000.00');
      expect(specFields.find((f) => f.label === 'Associated Company')?.value).toBe('TCL Informatix Ltd (TCL)');
      expect(specFields.find((f) => f.label === 'Associated Company')?.hidden).toBe(false);
      expect(specFields.find((f) => f.label === 'Tax Treatment')?.value).toContain('Taxable');
      expect(specFields.find((f) => f.label === 'Disbursement Recurrence')?.value).toBe('One-Time Ad-Hoc');
      expect(specFields.find((f) => f.label === 'Status')?.value).toBe('Active');

      const descField = sections[1].fields[0];
      expect(descField.value).toBe('Annual Eid bonus');
    });

    it('formats PERCENTAGE calculation type with percentage of base salary and hides absent data', () => {
      const mockDetails = {
        id: 2,
        bonus_name: 'Performance Incentive',
        calculation_type: 'PERCENTAGE',
        percentage: '50',
        is_taxable: false,
        is_recurring: true,
        is_active: false,
      };

      const sections = buildBonusTypeDetailsSections(mockDetails);
      const specFields = sections[0].fields;
      expect(specFields.find((f) => f.label === 'Benefit Value / Rate')?.value).toBe('50% of Base Salary');
      expect(specFields.find((f) => f.label === 'Tax Treatment')?.value).toContain('Non-Taxable');
      expect(specFields.find((f) => f.label === 'Disbursement Recurrence')?.value).toBe('Recurring Cycle');
      expect(specFields.find((f) => f.label === 'Status')?.value).toBe('Inactive');
      expect(specFields.find((f) => f.label === 'Associated Company')?.hidden).toBe(true);
      expect(specFields.find((f) => f.label === 'Bonus Code')?.hidden).toBe(true);
    });

    it('formats PERFORMANCE calculation type with baseline or variable note', () => {
      const mockWithBaseline = {
        id: 3,
        bonus_name: 'Sales Commission',
        calculation_type: 'PERFORMANCE',
        default_amount: '5000.00',
        amount_display: '5,000.00',
        is_active: true,
      };

      const sectionsWithBase = buildBonusTypeDetailsSections(mockWithBaseline);
      expect(sectionsWithBase[0].fields.find((f) => f.label === 'Benefit Value / Rate')?.value).toBe('৳5,000.00');

      const mockVariable = {
        id: 4,
        bonus_name: 'Quarterly Bonus',
        calculation_type: 'PERFORMANCE',
        default_amount: null,
        is_active: true,
      };

      const sectionsVariable = buildBonusTypeDetailsSections(mockVariable);
      expect(sectionsVariable[0].fields.find((f) => f.label === 'Benefit Value / Rate')?.value).toBe('Performance Based / Variable');
    });

    it('hides Associated Company and Bonus Code when data is absent', () => {
      const mockDetails = {
        id: 5,
        bonus_name: 'Ad-hoc Bonus',
        calculation_type: 'FIXED',
        default_amount: '1000.00',
        is_active: true,
      };

      const sections = buildBonusTypeDetailsSections(mockDetails);
      const specFields = sections[0].fields;
      expect(specFields.find((f) => f.label === 'Associated Company')?.hidden).toBe(true);
      expect(specFields.find((f) => f.label === 'Bonus Code')?.hidden).toBe(true);
    });

    it('returns empty array when details is null', () => {
      expect(buildBonusTypeDetailsSections(null)).toEqual([]);
    });

    it('declares valid bonusTypeDetailConfig getters', () => {
      const mockRecord = {
        bonus_name: 'Festival Bonus',
        bonus_code: 'BON-001',
        is_active: true,
        calculation_type: 'PERCENTAGE',
        calculation_type_display: 'Percentage of Salary',
        percentage: 50,
        is_taxable: true,
      };
      expect(bonusTypeDetailConfig.title(mockRecord)).toBe('Festival Bonus');
      expect(bonusTypeDetailConfig.subtitle(mockRecord)).toBe('Code: BON-001');
      expect(bonusTypeDetailConfig.status(mockRecord)).toBe('active');
      expect(bonusTypeDetailConfig.stats).toHaveLength(3);
      expect(bonusTypeDetailConfig.buildSections).toBe(buildBonusTypeDetailsSections);
    });
  });
});
