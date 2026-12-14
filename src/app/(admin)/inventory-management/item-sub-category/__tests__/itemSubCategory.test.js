import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, isErpPath, DROPDOWN_REGISTRY } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import {
  ITEM_SUB_CATEGORY_CONFIG,
  ITEM_SUBCATEGORY_ITEMS_TAB,
} from '../config/module.config';
import { ITEM_SUB_CATEGORY_DETAIL_CONFIG } from '../config/detail.config';
import {
  itemSubcategoryCreateSchema,
  itemSubcategoryEditSchema,
  normalizeItemSubcategoryPayload,
  buildItemSubcategoryFormConfig,
  ITEM_SUBCATEGORY_FORM_CONFIG,
} from '../config/form.config';
import {
  itemSubcategoryApi,
  itemSubcategoryBulkApi,
  ITEM_SUBCATEGORY_BASE_PATH,
  ITEM_SUBCATEGORY_UTILS_URL,
} from '../utils/itemSubcategoryApi';

describe('Item Sub-Category Module (PR 3A)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(ITEM_SUB_CATEGORY_CONFIG);

  testCrudApi(itemSubcategoryApi, {
    basePath: ITEM_SUBCATEGORY_BASE_PATH,
    utilsBasePath: ITEM_SUBCATEGORY_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(itemSubcategoryCreateSchema, {
    validPayload: {
      category: '5',
      name: 'Portland Cement',
    },
    invalidCases: [
      {
        description: 'missing category',
        payload: { category: '', name: 'Portland Cement' },
        expectedPath: 'category',
      },
      {
        description: 'blank subcategory name',
        payload: { category: '5', name: '   ' },
        expectedPath: 'name',
      },
    ],
  });

  it('calls fixed ERP model-history URL, getItems, bulk upload, and dropdown contract', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});

    await itemSubcategoryApi.getItems('1', '9');
    expect(getSpy).toHaveBeenCalledWith(`${ITEM_SUBCATEGORY_BASE_PATH}/fetch-items/`, {
      params: { company_id: '1', sub_category_id: '9' },
    });

    await itemSubcategoryApi.getHistory(9);
    expect(getSpy).toHaveBeenCalledWith(
      `${ITEM_SUBCATEGORY_BASE_PATH}/9/get-item-subcategory-history/`
    );

    await itemSubcategoryApi.getModelHistory({ company_id: '1' });
    expect(getSpy).toHaveBeenCalledWith(
      `${ITEM_SUBCATEGORY_BASE_PATH}/get-item-subcategory-model-history/`,
      { params: { company_id: '1' } }
    );

    expect(isErpPath(`${ITEM_SUBCATEGORY_BASE_PATH}/bulk`)).toBe(true);
    expect(typeof itemSubcategoryBulkApi.upload).toBe('function');
    expect(ITEM_SUB_CATEGORY_DETAIL_CONFIG.guideId).toBe('item-sub-category/detail');
    expect(DROPDOWN_REGISTRY.erp_inv_subcat_category.apiKey).toBe('item_categories');

    expect(normalizeItemSubcategoryPayload({ category: '5', name: ' Rods ' })).toEqual({
      category: 5,
      name: 'Rods',
    });
    expect(
      normalizeItemSubcategoryPayload({ category: '5', name: ' Rods ' }, { isEdit: true })
    ).toEqual({
      name: 'Rods',
    });
    expect(itemSubcategoryEditSchema.safeParse({ name: 'Rods' }).success).toBe(true);
    expect(ITEM_SUBCATEGORY_FORM_CONFIG.fields[0].editDisabled).toBe(true);
    expect(ITEM_SUBCATEGORY_ITEMS_TAB.parentKey).toBe('sub_category_id');
    const nestedCfg = buildItemSubcategoryFormConfig({
      defaultCompanyId: '1',
      defaultCategoryId: '9',
      lockCompany: true,
      lockCategory: true,
    });
    expect(nestedCfg.defaultValues.category).toBe('9');
    expect(nestedCfg.fields[2].disabled).toBe(true);
  });
});
