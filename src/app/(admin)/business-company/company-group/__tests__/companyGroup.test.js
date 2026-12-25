import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { COMPANY_GROUP_CONFIG } from '../config/module.config';
import { companyGroupApi, toFormData } from '../utils/companyGroupApi';
import { companyGroupSchema, editCompanyGroupSchema } from '../config/form.config';

describe('Company Group Module (Refactored Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Config Contract Test
  testModuleConfig(COMPANY_GROUP_CONFIG);

  describe('Module Configuration Spec', () => {
    it('declares requireCompany as false (global entity)', () => {
      expect(COMPANY_GROUP_CONFIG.requireCompany).toBe(false);
    });

    it('identifies as an HRM module (isHrm = true)', () => {
      expect(COMPANY_GROUP_CONFIG.isHrm).toBe(true);
    });

    it('declares proper headerActions and listActions', () => {
      expect(COMPANY_GROUP_CONFIG.headerActions).toContain('create');
      expect(COMPANY_GROUP_CONFIG.headerActions).toContain('modelHistory');
      expect(COMPANY_GROUP_CONFIG.listActions).toContain('view');
      expect(COMPANY_GROUP_CONFIG.listActions).toContain('history');
      expect(COMPANY_GROUP_CONFIG.listActions).toContain('delete');
    });

    it('declares hasDetailsPage as true with proper basePath', () => {
      expect(COMPANY_GROUP_CONFIG.hasDetailsPage).toBe(true);
      expect(COMPANY_GROUP_CONFIG.basePath).toBe('/business-company/company-group');
    });

    it('declares search placeholder config', () => {
      expect(COMPANY_GROUP_CONFIG.search.placeholder).toBe(
        'Search by group name, city, website...'
      );
    });
  });

  // 2. Generalized API Contract Test
  testCrudApi(companyGroupApi, {
    basePath: COMPANY_GROUP_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  // 3. Custom Workflow API Endpoints
  describe('Specific Workflow API Endpoints', () => {
    it('queries model history with params', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue([]);
      await companyGroupApi.getModelHistory({ page: 2 });
      expect(getSpy).toHaveBeenCalledWith(
        `${COMPANY_GROUP_CONFIG.apiBasePath}/model-history/`,
        { params: { page: 2 } }
      );
    });

    it('queries utils with params and returns countries', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ countries: [{ value: 'BD', label: 'Bangladesh' }] });
      const res = await companyGroupApi.getUtils();
      expect(getSpy).toHaveBeenCalledWith(
        `${COMPANY_GROUP_CONFIG.apiBasePath}/utils/`,
        { params: {} }
      );
      expect(res.countries).toBeDefined();
    });

    it('toFormData converts plain object correctly', () => {
      const data = {
        name: 'Apex Group',
        description: 'Holding group',
        website: 'https://apex.com',
      };
      const formData = toFormData(data);
      expect(formData.get('name')).toBe('Apex Group');
      expect(formData.get('description')).toBe('Holding group');
      expect(formData.get('website')).toBe('https://apex.com');
    });

    it('toFormData with clearEmpty=true preserves empty strings', () => {
      const data = {
        name: 'Apex Group',
        description: '',
      };
      const formData = toFormData(data, { clearEmpty: true });
      expect(formData.get('name')).toBe('Apex Group');
      expect(formData.get('description')).toBe('');
    });

    it('update omits null/undefined brand asset fields when no file is uploaded', async () => {
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValue({});
      await companyGroupApi.update(42, {
        name: 'Apex Group',
        description: '',
        logo: null,
        big_logo: null,
        small_logo: undefined,
        favicon: null,
      });
      expect(patchSpy).toHaveBeenCalledWith(
        `${COMPANY_GROUP_CONFIG.apiBasePath}/42/update/`,
        {
          name: 'Apex Group',
          description: '',
        }
      );
    });
  });

  // 4. Generalized Zod Schema Validation Test
  testZodSchema(companyGroupSchema, {
    validPayload: {
      name: 'Apex Holdings',
      website: 'https://apex.com',
      founded_date: '2010-05-15',
      headquarters_country: 'BD',
      headquarters_city: 'Dhaka',
      description: 'Parent holding company for multiple businesses',
    },
    invalidCases: [
      {
        description: 'missing company group name',
        payload: {
          name: '',
          website: 'https://apex.com',
        },
        expectedPath: 'name',
        expectedError: 'required',
      },
      {
        description: 'company group name exceeds 100 characters',
        payload: {
          name: 'A'.repeat(101),
        },
        expectedPath: 'name',
        expectedError: 'cannot exceed 100 characters',
      },
      {
        description: 'invalid website url format',
        payload: {
          name: 'Apex Holdings',
          website: 'not-a-valid-domain',
        },
        expectedPath: 'website',
        expectedError: 'valid website URL',
      },
    ],
  });

  // 5. Edit Schema Validation
  describe('Edit Schema Validation', () => {
    it('validates a valid edit payload', () => {
      const validEditPayload = {
        name: 'Updated Holdings Group',
        website: 'https://updated-apex.com',
        description: 'Updated description note',
      };
      const result = editCompanyGroupSchema.safeParse(validEditPayload);
      expect(result.success).toBe(true);
    });

    it('rejects an empty name in edit payload', () => {
      const invalidEditPayload = {
        name: '   ',
        website: 'https://apex.com',
      };
      const result = editCompanyGroupSchema.safeParse(invalidEditPayload);
      expect(result.success).toBe(false);
      expect(result.error.issues[0].path).toContain('name');
    });
  });
});
