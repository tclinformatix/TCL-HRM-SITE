import { describe, it, expect, vi, beforeEach } from 'vitest';
import { erpHttp, getDropdownConfig } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { ASSET_SUB_CATEGORY_CONFIG } from '../config/module.config';
import { ASSET_SUB_CATEGORY_DETAIL_CONFIG } from '../config/detail.config';
import {
  assetSubCategorySchema,
  normalizeAssetSubCategoryPayload,
} from '../config/form.config';
import {
  assetSubCategoryApi,
  ASSET_SUB_CATEGORY_BASE_PATH,
  ASSET_SUB_CATEGORY_UTILS_URL,
} from '../utils/assetSubCategoryApi';

describe('Asset Sub Category Module (PR 2A)', () => {
  testModuleConfig(ASSET_SUB_CATEGORY_CONFIG);

  testCrudApi(assetSubCategoryApi, {
    basePath: ASSET_SUB_CATEGORY_BASE_PATH,
    utilsBasePath: ASSET_SUB_CATEGORY_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils', 'getHistory'],
  });

  testZodSchema(assetSubCategorySchema, {
    validPayload: {
      category: '12',
      name: 'Excavators',
      description: 'Hydraulic excavators',
    },
    invalidCases: [
      {
        description: 'missing parent category',
        payload: { category: '', name: 'Excavators' },
        expectedPath: 'category',
      },
      {
        description: 'empty sub-category name',
        payload: { category: '12', name: '' },
        expectedPath: 'name',
      },
    ],
  });

  describe('Sub-Category Contracts', () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it('wires erp_asset_category MetadataBuilder dropdown filter', () => {
      expect(ASSET_SUB_CATEGORY_CONFIG.filterKeys).toEqual(['erp_asset_category']);
      expect(getDropdownConfig('erp_asset_category')?.apiKey).toBe('categories');
      expect(ASSET_SUB_CATEGORY_DETAIL_CONFIG.guideId).toBe('asset-sub-category/detail');
    });

    it('normalizes create vs update payloads', () => {
      expect(
        normalizeAssetSubCategoryPayload(
          { category: '7', name: ' Laptops ', description: 'Workstations' },
          { companyId: 'co-1', isCreate: true }
        )
      ).toEqual({
        category: 7,
        name: 'Laptops',
        description: 'Workstations',
        company_id: 'co-1',
      });

      expect(
        normalizeAssetSubCategoryPayload(
          { category: '7', name: ' Laptops ', description: 'Updated' },
          { isCreate: false }
        )
      ).toEqual({
        name: 'Laptops',
        description: 'Updated',
      });
    });

    it('queries sub-category assets via erpHttp', async () => {
      const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({ results: [], count: 0 });
      await assetSubCategoryApi.getAssetsBySubCategory('co-1', 14, {
        pageSize: 20,
        page: 2,
        filters: { search: 'CAT' },
      });
      expect(getSpy).toHaveBeenCalledWith(`${ASSET_SUB_CATEGORY_BASE_PATH}/14/list-asset/`, {
        params: {
          company_id: 'co-1',
          page_size: 20,
          page: 2,
          search: 'CAT',
        },
      });
    });

    it('exports ASSET_SUB_CATEGORY_FORM_CONFIG with fetchDetail, initialOption hydration, and tab config', async () => {
      const { ASSET_SUB_CATEGORY_FORM_CONFIG, buildAssetSubCategoryFormConfig } = await import(
        '../config/form.config'
      );
      const { SUB_CATEGORY_ASSETS_TAB_CONFIG } = await import('../config/module.config');

      expect(ASSET_SUB_CATEGORY_FORM_CONFIG.fetchDetail).toBe(true);
      expect(
        ASSET_SUB_CATEGORY_FORM_CONFIG.fields.find((f) => f.name === 'company')?.editDisabled
      ).toBe(true);
      expect(SUB_CATEGORY_ASSETS_TAB_CONFIG.parentKey).toBe('sub_category_id');

      const scoped = buildAssetSubCategoryFormConfig({
        defaultCompanyId: 'co-2',
        defaultCategoryId: '11',
        defaultCategoryLabel: 'Vehicles',
        lockCategory: true,
      });
      expect(scoped.defaultValues.company).toBe('co-2');
      expect(scoped.defaultValues.category).toBe('11');
      expect(
        scoped.initialValues({ category_id: 11, category_name: 'Vehicles', name: 'SUV' }).category
      ).toBe('11');
    });
  });
});
