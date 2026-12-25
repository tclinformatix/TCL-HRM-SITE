import { describe, it, expect, vi, beforeEach } from 'vitest';
import { erpHttp, getDropdownConfig } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { ASSET_SIGNATORY_CONFIG } from '../config/module.config';
import { ASSET_SIGNATORY_DETAIL_CONFIG } from '../config/detail.config';
import {
  assetSignatorySchema,
  normalizeAssetSignatoryPayload,
} from '../config/form.config';
import {
  assetSubCategorySignatoryApi,
  ASSET_SIGNATORY_BASE_PATH,
  ASSET_SIGNATORY_UTILS_URL,
} from '../utils/assetSubCategorySignatoryApi';

describe('Asset Sub Category Signatory Module (PR 2A)', () => {
  testModuleConfig(ASSET_SIGNATORY_CONFIG);

  testCrudApi(assetSubCategorySignatoryApi, {
    basePath: ASSET_SIGNATORY_BASE_PATH,
    utilsBasePath: ASSET_SIGNATORY_UTILS_URL,
    client: erpHttp,
    updateMethod: 'patch',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils', 'getHistory'],
  });

  testZodSchema(assetSignatorySchema, {
    validPayload: {
      level_number: 1,
      name: 'Department Head Approval',
      signatory_employee_ids: ['EMP-001'],
    },
    invalidCases: [
      {
        description: 'level_number less than 1',
        payload: {
          level_number: 0,
          name: 'Invalid Level',
          signatory_employee_ids: ['EMP-001'],
        },
        expectedPath: 'level_number',
      },
      {
        description: 'empty layer name',
        payload: {
          level_number: 1,
          name: '',
          signatory_employee_ids: ['EMP-001'],
        },
        expectedPath: 'name',
      },
      {
        description: 'no signatories selected',
        payload: {
          level_number: 1,
          name: 'Level 1',
          signatory_employee_ids: [],
        },
        expectedPath: 'signatory_employee_ids',
      },
    ],
  });

  describe('MetadataBuilder & Signatory Contracts', () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it('uses pk valueKey for signatory category and sub-category dropdowns', () => {
      expect(getDropdownConfig('erp_asset_sig_category')?.valueKey).toBe('pk');
      expect(getDropdownConfig('erp_asset_sig_sub_category')?.valueKey).toBe('pk');
      expect(ASSET_SIGNATORY_DETAIL_CONFIG.guideId).toBe(
        'asset-subcategory-signatory/detail'
      );
    });

    it('fetches paginated company employees via MetadataBuilder ?employees=true', async () => {
      const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({ employees: { results: [] } });
      await assetSubCategorySignatoryApi.getEmployees({
        companyId: 'co-1',
        search: 'Rahim',
        page: 2,
      });
      expect(getSpy).toHaveBeenCalledWith(ASSET_SIGNATORY_UTILS_URL, {
        params: {
          employees: 'true',
          company_id: 'co-1',
          employee_search: 'Rahim',
          employees_page: 2,
        },
      });
    });

    it('normalizes signatory create vs update payloads cleanly', () => {
      expect(
        normalizeAssetSignatoryPayload(
          { level_number: '2', name: ' Finance Check ', signatory_employee_ids: ['EMP-2'] },
          { subCategoryId: '9' }
        )
      ).toEqual({
        sub_category: 9,
        level_number: 2,
        name: 'Finance Check',
        signatory_employee_ids: ['EMP-2'],
      });

      expect(
        normalizeAssetSignatoryPayload(
          { level_number: '2', name: ' Final Layer ', signatory_employee_ids: ['EMP-3'] },
          { subCategoryId: '9', isEdit: true }
        )
      ).toEqual({
        name: 'Final Layer',
        signatory_employee_ids: ['EMP-3'],
      });
    });
  });
});
