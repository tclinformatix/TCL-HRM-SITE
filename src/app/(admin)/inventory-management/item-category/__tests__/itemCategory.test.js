import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, isErpPath, DROPDOWN_REGISTRY } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import {
  ITEM_CATEGORY_CONFIG,
  ITEM_CATEGORY_SUBCATEGORIES_TAB,
  ITEM_CATEGORY_ITEMS_TAB,
} from '../config/module.config';
import { ITEM_CATEGORY_DETAIL_CONFIG } from '../config/detail.config';
import {
  itemCategoryCreateSchema,
  itemCategoryEditSchema,
  normalizeItemCategoryPayload,
  buildItemCategoryFormConfig,
  ITEM_CATEGORY_FORM_CONFIG,
} from '../config/form.config';
import {
  itemCategoryApi,
  itemCategoryBulkApi,
  ITEM_CATEGORY_BASE_PATH,
  ITEM_CATEGORY_UTILS_URL,
} from '../utils/itemCategoryApi';

describe('Item Category Module (PR 3A)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(ITEM_CATEGORY_CONFIG);

  testCrudApi(itemCategoryApi, {
    basePath: ITEM_CATEGORY_BASE_PATH,
    utilsBasePath: ITEM_CATEGORY_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(itemCategoryCreateSchema, {
    validPayload: {
      company: '1',
      name: 'Raw Materials',
      valuation_method: 'WEIGHTED_AVG',
      category_priority: 10,
      is_active: true,
    },
    invalidCases: [
      {
        description: 'missing company',
        payload: {
          company: '',
          name: 'Raw Materials',
          valuation_method: 'WEIGHTED_AVG',
        },
        expectedPath: 'company',
      },
      {
        description: 'missing category name',
        payload: {
          company: '1',
          name: '',
          valuation_method: 'WEIGHTED_AVG',
        },
        expectedPath: 'name',
      },
      {
        description: 'missing valuation method',
        payload: {
          company: '1',
          name: 'Raw Materials',
          valuation_method: '',
        },
        expectedPath: 'valuation_method',
      },
    ],
  });

  it('supports custom endpoints, history, bulk upload, and MetadataBuilder dropdowns', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const patchSpy = vi.spyOn(erpHttp, 'patch').mockResolvedValue({});

    await itemCategoryApi.toggleStatus(5);
    expect(patchSpy).toHaveBeenCalledWith(`${ITEM_CATEGORY_BASE_PATH}/5/toggle-status/`);

    await itemCategoryApi.getSubCategories('1', '5');
    expect(getSpy).toHaveBeenCalledWith(`${ITEM_CATEGORY_BASE_PATH}/fetch-sub-categories/`, {
      params: { company_id: '1', category_id: '5' },
    });

    await itemCategoryApi.getItems('1', '5');
    expect(getSpy).toHaveBeenCalledWith(`${ITEM_CATEGORY_BASE_PATH}/fetch-items/`, {
      params: { company_id: '1', category_id: '5' },
    });

    await itemCategoryApi.getHistory(5);
    expect(getSpy).toHaveBeenCalledWith(`${ITEM_CATEGORY_BASE_PATH}/5/get-item-category-history/`);

    await itemCategoryApi.getModelHistory({ company_id: '1' });
    expect(getSpy).toHaveBeenCalledWith(
      `${ITEM_CATEGORY_BASE_PATH}/get-item-category-model-history/`,
      { params: { company_id: '1' } }
    );

    expect(isErpPath(`${ITEM_CATEGORY_BASE_PATH}/bulk`)).toBe(true);
    expect(typeof itemCategoryBulkApi.upload).toBe('function');
    expect(ITEM_CATEGORY_DETAIL_CONFIG.guideId).toBe('item-category/detail');
    expect(DROPDOWN_REGISTRY.erp_inv_account.searchParam).toBe('account_search');
    expect(DROPDOWN_REGISTRY.erp_inv_parent_category.searchParam).toBe('item_categories_search');
  });

  it('normalizes create and edit payloads with nullable GL account IDs', () => {
    expect(
      normalizeItemCategoryPayload({
        company: '1',
        name: ' Cement ',
        parent: '',
        valuation_method: 'FIFO',
        inventory_account: '100',
        cogs_account: '',
        category_priority: '5',
        is_active: true,
      })
    ).toEqual({
      company: 1,
      name: 'Cement',
      parent: null,
      valuation_method: 'FIFO',
      inventory_account: 100,
      cogs_account: null,
      adjustment_account: null,
      wip_account: null,
      direct_cost_account: null,
      category_priority: 5,
      is_active: true,
    });

    expect(
      itemCategoryEditSchema.safeParse({
        name: 'Steel',
        valuation_method: 'WEIGHTED_AVG',
        category_priority: 0,
        is_active: true,
      }).success
    ).toBe(true);

    expect(
      itemCategoryEditSchema.safeParse({
        _selfId: '5',
        parent: '5',
        name: 'Steel',
        valuation_method: 'WEIGHTED_AVG',
      }).success
    ).toBe(false);

    expect(ITEM_CATEGORY_FORM_CONFIG.fields[0].editDisabled).toBe(true);
    expect(ITEM_CATEGORY_SUBCATEGORIES_TAB.parentKey).toBe('category_id');
    expect(ITEM_CATEGORY_ITEMS_TAB.parentKey).toBe('category_id');
    expect(buildItemCategoryFormConfig({ defaultCompanyId: '2' }).defaultValues.company).toBe('2');
  });
});
