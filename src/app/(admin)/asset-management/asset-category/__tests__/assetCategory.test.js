import { describe, it, expect, vi, beforeEach } from 'vitest';
import { erpHttp } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { ASSET_CATEGORY_CONFIG } from '../config/module.config';
import { ASSET_CATEGORY_DETAIL_CONFIG } from '../config/detail.config';
import {
  assetCategorySchema,
  normalizeAssetCategoryPayload,
} from '../config/form.config';
import {
  assetCategoryApi,
  ASSET_CATEGORY_BASE_PATH,
  ASSET_CATEGORY_UTILS_URL,
} from '../utils/assetCategoryApi';

describe('Asset Category Module (PR 2A)', () => {
  testModuleConfig(ASSET_CATEGORY_CONFIG);

  testCrudApi(assetCategoryApi, {
    basePath: ASSET_CATEGORY_BASE_PATH,
    utilsBasePath: ASSET_CATEGORY_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils', 'getHistory'],
  });

  testZodSchema(assetCategorySchema, {
    validPayload: {
      name: 'Heavy Machinery',
      description: 'Excavators and cranes',
      default_is_depreciable: true,
      default_depreciation_method: 'STRAIGHT_LINE',
      default_useful_life_months: '60',
      default_residual_percent: '10',
      default_depreciation_rate: '',
      default_convention: 'FULL_MONTH',
    },
    invalidCases: [
      {
        description: 'empty category name',
        payload: {
          name: '',
          default_residual_percent: '10',
        },
        expectedPath: 'name',
      },
      {
        description: 'residual percent above 100',
        payload: {
          name: 'IT Equipment',
          default_residual_percent: '150',
        },
        expectedPath: 'default_residual_percent',
      },
      {
        description: 'reducing balance without depreciation rate',
        payload: {
          name: 'Vehicles',
          default_is_depreciable: true,
          default_depreciation_method: 'REDUCING_BALANCE',
          default_useful_life_months: '60',
          default_residual_percent: '10',
          default_depreciation_rate: '',
          default_convention: 'FULL_MONTH',
        },
        expectedPath: 'default_depreciation_rate',
      },
    ],
  });

  describe('Field Requirements & Normalization Contracts', () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it('clears depreciation rate when method is STRAIGHT_LINE and sets company on create', () => {
      const payload = normalizeAssetCategoryPayload(
        {
          name: '  Office Furniture  ',
          description: 'Desks',
          default_is_depreciable: true,
          default_depreciation_method: 'STRAIGHT_LINE',
          default_useful_life_months: '36',
          default_residual_percent: '5',
          default_depreciation_rate: '20',
          default_convention: 'FULL_MONTH',
        },
        { companyId: 'co-1', isCreate: true }
      );
      expect(payload).toEqual({
        name: 'Office Furniture',
        description: 'Desks',
        default_is_depreciable: true,
        default_depreciation_method: 'STRAIGHT_LINE',
        default_useful_life_months: 36,
        default_residual_percent: 5,
        default_depreciation_rate: null,
        default_convention: 'FULL_MONTH',
        company: 'co-1',
      });
    });

    it('hits nested field-requirement endpoints via erpHttp', async () => {
      const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValueOnce({ id: 9 });
      const patchSpy = vi.spyOn(erpHttp, 'patch').mockResolvedValueOnce({ id: 9 });
      const delSpy = vi.spyOn(erpHttp, 'delete').mockResolvedValueOnce(null);
      const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({ history: [] });

      await assetCategoryApi.setFieldRequirement(5, {
        field_name: 'serial_no',
        requirement: 'REQUIRED',
      });
      expect(postSpy).toHaveBeenCalledWith(
        `${ASSET_CATEGORY_BASE_PATH}/5/field-requirement/set/`,
        { field_name: 'serial_no', requirement: 'REQUIRED' }
      );

      await assetCategoryApi.updateFieldRequirement(5, 9, { requirement: 'OPTIONAL' });
      expect(patchSpy).toHaveBeenCalledWith(
        `${ASSET_CATEGORY_BASE_PATH}/5/field-requirement/9/update/`,
        { requirement: 'OPTIONAL' }
      );

      await assetCategoryApi.deleteFieldRequirement(5, 9);
      expect(delSpy).toHaveBeenCalledWith(
        `${ASSET_CATEGORY_BASE_PATH}/5/field-requirement/9/delete/`
      );

      await assetCategoryApi.getFieldRequirementHistory(5, 9);
      expect(getSpy).toHaveBeenCalledWith(
        `${ASSET_CATEGORY_BASE_PATH}/5/field-requirement/9/get-asset-field-requirement-history/`
      );
    });

    it('exposes detail config guideId', () => {
      expect(ASSET_CATEGORY_DETAIL_CONFIG.guideId).toBe('asset-category/detail');
    });
  });
});
