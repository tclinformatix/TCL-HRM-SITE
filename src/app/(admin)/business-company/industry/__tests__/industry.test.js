import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { INDUSTRY_CONFIG } from '../config/module.config';
import { industryApi } from '../utils/industryApi';
import { industrySchema, editIndustrySchema } from '../config/form.config';
import { buildIndustryDetailsSections, industryDetailConfig } from '../config/detail.config';

describe('Industry Module (Refactored Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Config Contract Test
  testModuleConfig(INDUSTRY_CONFIG);

  describe('Module Configuration Spec', () => {
    it('declares requireCompany as false (global entity)', () => {
      expect(INDUSTRY_CONFIG.requireCompany).toBe(false);
    });

    it('identifies as an HRM module (isHrm = true)', () => {
      expect(INDUSTRY_CONFIG.isHrm).toBe(true);
    });

    it('declares proper headerActions and listActions', () => {
      expect(INDUSTRY_CONFIG.headerActions).toContain('create');
      expect(INDUSTRY_CONFIG.headerActions).toContain('modelHistory');
      expect(INDUSTRY_CONFIG.listActions).toContain('view');
      expect(INDUSTRY_CONFIG.listActions).toContain('edit');
      expect(INDUSTRY_CONFIG.listActions).toContain('history');
      expect(INDUSTRY_CONFIG.listActions).toContain('delete');
    });

    it('declares hasDetailsPage as false for modal-only preview', () => {
      expect(INDUSTRY_CONFIG.hasDetailsPage).toBe(false);
    });

    it('declares filters, defaultCollapsedFilters, and search config', () => {
      expect(INDUSTRY_CONFIG.defaultCollapsedFilters).toBe(true);
      expect(INDUSTRY_CONFIG.filterKeys).toEqual(['industry_type']);
      expect(INDUSTRY_CONFIG.search.placeholder).toBe('Search by industry name, description...');
    });
  });

  // 2. Generalized API Contract Test
  testCrudApi(industryApi, {
    basePath: INDUSTRY_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  // 3. Custom API Action Endpoint Contract Tests
  describe('Specific Workflow API Endpoints', () => {
    it('queries model history with params', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue([]);
      await industryApi.getModelHistory({ page: 2 });
      expect(getSpy).toHaveBeenCalledWith(
        `${INDUSTRY_CONFIG.apiBasePath}/model-history/`,
        { params: { page: 2 } }
      );
    });

    it('queries utils with params', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ industry_type: {} });
      await industryApi.getUtils({ static: 'true' });
      expect(getSpy).toHaveBeenCalledWith(
        `${INDUSTRY_CONFIG.apiBasePath}/utils/`,
        { params: { static: 'true' } }
      );
    });

    it('getById falls back to fetch-all if direct endpoints throw', async () => {
      const getSpy = vi.spyOn(http, 'get').mockImplementation((url) => {
        if (url.includes('/fetch-all/')) {
          return Promise.resolve({
            results: [{ id: 42, name: 'Fallback Industry' }],
          });
        }
        return Promise.reject(new Error('Endpoint not found'));
      });

      const result = await industryApi.getById(42);
      expect(result).toEqual({ id: 42, name: 'Fallback Industry' });
      expect(getSpy).toHaveBeenCalled();
    });
  });

  // 4. Generalized Zod Schema Validation Test
  testZodSchema(industrySchema, {
    validPayload: {
      name: 'Information Technology',
      industry_type: 'IT',
      description: 'Software, hardware, and IT services',
    },
    invalidCases: [
      {
        description: 'missing industry name',
        payload: {
          name: '',
          industry_type: 'IT',
        },
        expectedPath: 'name',
        expectedError: 'required',
      },
      {
        description: 'industry name exceeds 100 characters',
        payload: {
          name: 'A'.repeat(101),
          industry_type: 'IT',
        },
        expectedPath: 'name',
        expectedError: 'cannot exceed 100 characters',
      },
      {
        description: 'missing industry type',
        payload: {
          name: 'Textile',
          industry_type: '',
        },
        expectedPath: 'industry_type',
        expectedError: 'required',
      },
    ],
  });

  // 5. Edit Schema Validation
  describe('Edit Schema Validation', () => {
    it('validates a valid edit payload', () => {
      const validEditPayload = {
        name: 'Healthcare & Pharmaceuticals',
        industry_type: 'HEALTH',
        description: 'Updated description',
      };
      const result = editIndustrySchema.safeParse(validEditPayload);
      expect(result.success).toBe(true);
    });

    it('rejects an empty name in edit payload', () => {
      const invalidEditPayload = {
        name: '   ',
        industry_type: 'HEALTH',
      };
      const result = editIndustrySchema.safeParse(invalidEditPayload);
      expect(result.success).toBe(false);
      expect(result.error.issues[0].path).toContain('name');
    });
  });

  // 6. Details Sections Config Test
  describe('Industry Details Sections Config', () => {
    it('formats industry details correctly when all fields are present', () => {
      const mockDetails = {
        id: 1,
        name: 'Telecommunications',
        industry_type: 'TELECOM',
        industry_type_display: 'Telecommunications & Media',
        description: 'Mobile and fixed network providers',
        created_at: '2025-01-15T10:30:00Z',
        updated_at: '2025-02-20T14:45:00Z',
      };

      const sections = buildIndustryDetailsSections(mockDetails);
      expect(sections).toHaveLength(2);
      expect(sections[0].title).toBe('Industry Information');
      expect(sections[1].title).toBe('Description');

      const infoFields = sections[0].fields;
      expect(infoFields.find((f) => f.label === 'Industry Name')?.value).toBe('Telecommunications');
      expect(infoFields.find((f) => f.label === 'Industry Type')?.value).toBe('Telecommunications & Media');
      expect(infoFields.find((f) => f.label === 'Created At')?.value).toBeDefined();
      expect(infoFields.find((f) => f.label === 'Updated At')?.value).toBeDefined();

      const descField = sections[1].fields[0];
      expect(descField.value).toBe('Mobile and fixed network providers');
    });

    it('hides description section when description is absent or empty', () => {
      const mockDetails = {
        id: 2,
        name: 'Finance & Banking',
        industry_type: 'FINANCE',
        description: '',
      };

      const sections = buildIndustryDetailsSections(mockDetails);
      expect(sections).toHaveLength(1);
      expect(sections[0].title).toBe('Industry Information');
      expect(sections.find((s) => s.title === 'Description')).toBeUndefined();
    });

    it('hides created_at and updated_at when absent', () => {
      const mockDetails = {
        id: 3,
        name: 'Agriculture',
        industry_type: 'AGRI',
      };

      const sections = buildIndustryDetailsSections(mockDetails);
      const infoFields = sections[0].fields;
      expect(infoFields.find((f) => f.label === 'Created At')).toBeUndefined();
      expect(infoFields.find((f) => f.label === 'Updated At')).toBeUndefined();
    });

    it('returns empty array when details is null', () => {
      expect(buildIndustryDetailsSections(null)).toEqual([]);
    });

    it('declares valid industryDetailConfig getters', () => {
      const mockRecord = {
        name: 'Construction',
        industry_type: 'CIVIL',
        industry_type_display: 'Civil Engineering',
      };
      expect(industryDetailConfig.title(mockRecord)).toBe('Construction');
      expect(industryDetailConfig.subtitle(mockRecord)).toBe('Civil Engineering');
      expect(industryDetailConfig.stats).toHaveLength(1);
    });
  });
});
