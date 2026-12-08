import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, isErpPath, DROPDOWN_REGISTRY } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import {
  ITEM_CONFIG,
  ITEM_SUPPLIERS_TAB,
  ITEM_UOMS_TAB,
  ITEM_UOM_CONVERSIONS_TAB,
  ITEM_SERIALS_TAB,
  ITEM_BATCHES_TAB,
} from '../config/module.config';
import { ITEM_DETAIL_CONFIG } from '../config/detail.config';
import {
  itemCreateSchema,
  itemEditSchema,
  supplierLinkCreateSchema,
  normalizeItemPayload,
  normalizeSupplierLinkPayload,
  buildSupplierLinkFormConfig,
} from '../config/form.config';
import {
  itemApi,
  itemBulkApi,
  ITEM_BASE_PATH,
  ITEM_UTILS_URL,
  ITEM_ANALYTICS_BASE_PATH,
} from '../utils/itemApi';

describe('Item Module (PR 3A)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(ITEM_CONFIG);

  testCrudApi(itemApi, {
    basePath: ITEM_BASE_PATH,
    utilsBasePath: ITEM_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(itemCreateSchema, {
    validPayload: {
      company: '1',
      sub_category: '4',
      name: '10mm Steel Rod',
      base_uom: '2',
      purchase_uom: '2',
      sale_uom: '2',
      is_stock_item: true,
    },
    invalidCases: [
      {
        description: 'missing company',
        payload: {
          company: '',
          sub_category: '4',
          name: '10mm Steel Rod',
          base_uom: '2',
          purchase_uom: '2',
          sale_uom: '2',
          is_stock_item: true,
        },
        expectedPath: 'company',
      },
      {
        description: 'missing sub_category',
        payload: {
          company: '1',
          sub_category: '',
          name: '10mm Steel Rod',
          base_uom: '2',
          purchase_uom: '2',
          sale_uom: '2',
          is_stock_item: true,
        },
        expectedPath: 'sub_category',
      },
      {
        description: 'no type flag selected',
        payload: {
          company: '1',
          sub_category: '4',
          name: '10mm Steel Rod',
          base_uom: '2',
          purchase_uom: '2',
          sale_uom: '2',
          is_stock_item: false,
          is_service: false,
          is_producible: false,
          is_tool: false,
          is_consumable: false,
        },
        expectedPath: 'is_stock_item',
      },
    ],
  });

  it('calls bulk activate/deactivate, clone, supplier links, and analytics endpoints', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});
    const patchSpy = vi.spyOn(erpHttp, 'patch').mockResolvedValue({});
    const deleteSpy = vi.spyOn(erpHttp, 'delete').mockResolvedValue({});

    await itemApi.toggleStatus(10);
    expect(patchSpy).toHaveBeenCalledWith(`${ITEM_BASE_PATH}/10/toggle-status/`);

    await itemApi.bulkActivate([1, 2]);
    expect(postSpy).toHaveBeenCalledWith(`${ITEM_BASE_PATH}/bulk-activate/`, { item_ids: [1, 2] });

    await itemApi.bulkDeactivate([3]);
    expect(postSpy).toHaveBeenCalledWith(`${ITEM_BASE_PATH}/bulk-deactivate/`, { item_ids: [3] });

    await itemApi.clone(10, { new_name: 'Rod Copy' });
    expect(postSpy).toHaveBeenCalledWith(`${ITEM_BASE_PATH}/10/clone-item/`, {
      new_name: 'Rod Copy',
    });

    await itemApi.listSuppliers(10, { page: 1, page_size: 10 });
    expect(getSpy).toHaveBeenCalledWith(`${ITEM_BASE_PATH}/10/suppliers/`, {
      params: { page: 1, page_size: 10 },
    });

    await itemApi.addSupplier(10, { supplier: 7, is_preferred: true });
    expect(postSpy).toHaveBeenCalledWith(`${ITEM_BASE_PATH}/10/add-supplier/`, {
      supplier: 7,
      is_preferred: true,
    });

    await itemApi.updateSupplier(10, { link_id: 5, lead_time_days: 3 });
    expect(patchSpy).toHaveBeenCalledWith(`${ITEM_BASE_PATH}/10/update-supplier/`, {
      link_id: 5,
      lead_time_days: 3,
    });

    await itemApi.setPreferredSupplier(10, 5);
    expect(postSpy).toHaveBeenCalledWith(`${ITEM_BASE_PATH}/10/set-preferred-supplier/`, {
      supplier: 5,
      link_id: 5,
    });

    await itemApi.removeSupplier(10, 5);
    expect(deleteSpy).toHaveBeenCalledWith(`${ITEM_BASE_PATH}/10/remove-supplier/`, {
      params: { link_id: 5 },
    });

    await itemApi.getCategorySummary('1');
    expect(getSpy).toHaveBeenCalledWith(`${ITEM_ANALYTICS_BASE_PATH}/category-summary/`, {
      params: { company_id: '1' },
    });

    await itemApi.getItemTypeDistribution('1');
    expect(getSpy).toHaveBeenCalledWith(`${ITEM_ANALYTICS_BASE_PATH}/item-type-distribution/`, {
      params: { company_id: '1' },
    });

    expect(isErpPath(`${ITEM_BASE_PATH}/bulk`)).toBe(true);
    expect(typeof itemBulkApi.upload).toBe('function');
    expect(ITEM_DETAIL_CONFIG.guideId).toBe('item/detail');
    expect(DROPDOWN_REGISTRY.erp_inv_item_sub_category.requiredDependencies).toContain(
      'category_id'
    );
  });

  it('normalizes item and supplier link payloads cleanly', () => {
    const createPayload = normalizeItemPayload({
      company: '1',
      name: ' Steel Rod ',
      sub_category: '4',
      base_uom: '2',
      purchase_uom: '2',
      sale_uom: '2',
      is_stock_item: true,
      min_stock_level: '10.000',
      reorder_qty: '50.000',
    });
    expect(createPayload.company).toBe(1);
    expect(createPayload.sub_category).toBe(4);
    expect(createPayload.name).toBe('Steel Rod');
    expect(createPayload.is_stock_item).toBe(true);

    expect(
      normalizeSupplierLinkPayload({
        supplier: '7',
        supplier_sku: ' SUP-1 ',
        last_purchase_price: '125.50',
        lead_time_days: '5',
        is_preferred: true,
      })
    ).toEqual({
      supplier: 7,
      supplier_sku: 'SUP-1',
      last_purchase_price: '125.50',
      lead_time_days: 5,
      is_preferred: true,
    });

    expect(supplierLinkCreateSchema.safeParse({ supplier: '7', is_preferred: false }).success).toBe(
      true
    );
    expect(
      itemEditSchema.safeParse({
        sub_category: '4',
        name: 'Steel Rod',
        base_uom: '2',
        purchase_uom: '2',
        sale_uom: '2',
        is_stock_item: true,
      }).success
    ).toBe(true);

    expect(ITEM_SUPPLIERS_TAB.parentKey).toBe('item_id');
    expect(ITEM_UOMS_TAB.key).toBe('uom');
    expect(ITEM_UOM_CONVERSIONS_TAB.key).toBe('uomConversion');
    expect(ITEM_SERIALS_TAB.parentKey).toBe('item_id');
    expect(ITEM_BATCHES_TAB.parentKey).toBe('item_id');
    const supForm = buildSupplierLinkFormConfig({ defaultCompanyId: '3' });
    expect(supForm.defaultValues.company).toBe('3');
    expect(supForm.transformSubmit({ supplier_sku: 'S-1' }, { record: { id: 9 } })).toEqual({
      link_id: 9,
      supplier_sku: 'S-1',
      last_purchase_price: null,
      lead_time_days: null,
      is_preferred: false,
    });
  });
});
