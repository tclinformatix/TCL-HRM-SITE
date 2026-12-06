import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, isErpPath, DROPDOWN_REGISTRY, FEATURE_KEYS } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { OPENING_STOCK_CONFIG } from '../config/module.config';
import { OPENING_STOCK_DETAIL_CONFIG } from '../config/detail.config';
import {
  OPENING_STOCK_SCHEMA,
  OPENING_STOCK_LINE_SCHEMA,
  OPENING_STOCK_REVERSE_SCHEMA,
  getOpeningStockDefaultValues,
  getOpeningStockLineDefaultValues,
} from '../config/form.config';
import {
  openingStockApi,
  OPENING_STOCK_BASE_PATH,
  OPENING_STOCK_UTILS_URL,
} from '../utils/opening-stockApi';

describe('Opening Stock Module (PR 3B)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(OPENING_STOCK_CONFIG);

  testCrudApi(openingStockApi, {
    basePath: OPENING_STOCK_BASE_PATH,
    utilsBasePath: OPENING_STOCK_UTILS_URL,
    client: erpHttp,
    updateMethod: 'patch',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(OPENING_STOCK_SCHEMA, {
    validPayload: {
      project: 'PRJ-01',
      warehouse_id: '5',
      cost_center_id: '3',
      equity_account_id: '101',
      opening_date: '2026-12-01',
      remarks: 'Initial balance',
    },
    invalidCases: [
      {
        description: 'missing project',
        payload: {
          project: '',
          warehouse_id: '5',
          cost_center_id: '3',
          equity_account_id: '101',
          opening_date: '2026-12-01',
        },
        expectedPath: 'project',
      },
      {
        description: 'missing warehouse_id',
        payload: {
          project: 'PRJ-01',
          warehouse_id: '',
          cost_center_id: '3',
          equity_account_id: '101',
          opening_date: '2026-12-01',
        },
        expectedPath: 'warehouse_id',
      },
      {
        description: 'missing cost_center_id',
        payload: {
          project: 'PRJ-01',
          warehouse_id: '5',
          cost_center_id: '',
          equity_account_id: '101',
          opening_date: '2026-12-01',
        },
        expectedPath: 'cost_center_id',
      },
      {
        description: 'missing equity_account_id',
        payload: {
          project: 'PRJ-01',
          warehouse_id: '5',
          cost_center_id: '3',
          equity_account_id: '',
          opening_date: '2026-12-01',
        },
        expectedPath: 'equity_account_id',
      },
      {
        description: 'missing opening_date',
        payload: {
          project: 'PRJ-01',
          warehouse_id: '5',
          cost_center_id: '3',
          equity_account_id: '101',
          opening_date: '',
        },
        expectedPath: 'opening_date',
      },
    ],
  });

  testZodSchema(OPENING_STOCK_LINE_SCHEMA, {
    validPayload: {
      item_id: '42',
      quantity: 25,
      entered_uom_id: '2',
      unit_cost: 120.5,
      bin_id: '7',
      batch_id: '9',
      remarks: 'Lot A',
    },
    invalidCases: [
      {
        description: 'missing item_id',
        payload: { item_id: '', quantity: 10, unit_cost: 5 },
        expectedPath: 'item_id',
      },
      {
        description: 'zero quantity',
        payload: { item_id: '42', quantity: 0, unit_cost: 5 },
        expectedPath: 'quantity',
      },
      {
        description: 'negative unit_cost',
        payload: { item_id: '42', quantity: 10, unit_cost: -1 },
        expectedPath: 'unit_cost',
      },
    ],
  });

  testZodSchema(OPENING_STOCK_REVERSE_SCHEMA, {
    validPayload: { reversal_reason: 'Wrong opening valuation' },
    invalidCases: [
      {
        description: 'blank reversal_reason',
        payload: { reversal_reason: '   ' },
        expectedPath: 'reversal_reason',
      },
    ],
  });

  it('routes opening stock paths via erpHttp and exposes line/workflow/history endpoints', async () => {
    expect(isErpPath(OPENING_STOCK_BASE_PATH)).toBe(true);
    expect(OPENING_STOCK_CONFIG.featureKey).toBe(FEATURE_KEYS.OPENING_STOCK);
    expect(OPENING_STOCK_CONFIG.modelName).toBe('Opening Stock');
    expect(OPENING_STOCK_DETAIL_CONFIG.guideId).toBe('opening-stock/detail');

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});
    const patchSpy = vi.spyOn(erpHttp, 'patch').mockResolvedValue({});
    const deleteSpy = vi.spyOn(erpHttp, 'delete').mockResolvedValue(null);

    await openingStockApi.getLines(12, { page: 2, page_size: 10, search: 'steel' });
    expect(getSpy).toHaveBeenCalledWith(
      `${OPENING_STOCK_BASE_PATH}/12/fetch-lines/`,
      expect.objectContaining({
        params: { page: 2, page_size: 10, search: 'steel' },
      })
    );

    await openingStockApi.addLine(12, { item_id: '42', quantity: 5, unit_cost: 10 });
    expect(postSpy).toHaveBeenCalledWith(`${OPENING_STOCK_BASE_PATH}/12/lines/add/`, {
      item_id: '42',
      quantity: 5,
      unit_cost: 10,
    });

    await openingStockApi.updateLine(12, 99, { quantity: 8 });
    expect(patchSpy).toHaveBeenCalledWith(`${OPENING_STOCK_BASE_PATH}/12/lines/99/update/`, {
      quantity: 8,
    });

    await openingStockApi.deleteLine(12, 99);
    expect(deleteSpy).toHaveBeenCalledWith(`${OPENING_STOCK_BASE_PATH}/12/lines/99/delete/`);

    await openingStockApi.submit(12);
    expect(postSpy).toHaveBeenCalledWith(`${OPENING_STOCK_BASE_PATH}/12/submit-approval/`, {});

    await openingStockApi.reject(12, 'Invalid cost');
    expect(postSpy).toHaveBeenCalledWith(`${OPENING_STOCK_BASE_PATH}/12/reject/`, {
      rejection_reason: 'Invalid cost',
    });

    await openingStockApi.reverse(12, 'Duplicate entry');
    expect(postSpy).toHaveBeenCalledWith(`${OPENING_STOCK_BASE_PATH}/12/reverse/`, {
      reversal_reason: 'Duplicate entry',
    });

    await openingStockApi.getHistory(12);
    await openingStockApi.getModelHistory({ company_id: 1 });
    await openingStockApi.getLineHistory(99);
    await openingStockApi.getLineModelHistory({ company_id: 1 });

    expect(getSpy).toHaveBeenCalledWith(`${OPENING_STOCK_BASE_PATH}/12/get-history/`);
    expect(getSpy).toHaveBeenCalledWith(`${OPENING_STOCK_BASE_PATH}/get-model-history/`, {
      params: { company_id: 1 },
    });
    expect(getSpy).toHaveBeenCalledWith(`${OPENING_STOCK_BASE_PATH}/99/get-line-history/`);
    expect(getSpy).toHaveBeenCalledWith(`${OPENING_STOCK_BASE_PATH}/get-line-model-history/`, {
      params: { company_id: 1 },
    });
  });

  it('verifies Opening Stock MetadataBuilder dropdown contracts and default value helpers', () => {
    expect(DROPDOWN_REGISTRY.erp_inv_opening_item).toMatchObject({
      apiKey: 'item',
      responseKey: 'item',
      searchParam: 'item_search',
      pageParam: 'item_page',
    });
    expect(DROPDOWN_REGISTRY.erp_inv_opening_warehouse).toMatchObject({
      apiKey: 'warehouses',
      requiredDependencies: ['project'],
      optionalDependencies: { project: 'project_code' },
    });
    expect(DROPDOWN_REGISTRY.erp_inv_opening_bin).toMatchObject({
      apiKey: 'bins',
      optionalDependencies: { warehouse_id: 'warehouse_id' },
    });
    expect(DROPDOWN_REGISTRY.erp_inv_opening_status).toMatchObject({
      isStatic: true,
      responseKey: 'opening_stock_status',
      queryParamKey: 'status',
    });

    const editHeader = getOpeningStockDefaultValues({
      warehouse_project: 'PRJ-02',
      warehouse: 5,
      cost_center: 3,
      equity_account: 101,
      opening_date: '2026-12-01',
      remarks: 'ok',
    });
    expect(editHeader).toEqual({
      project: 'PRJ-02',
      warehouse_id: '5',
      cost_center_id: '3',
      equity_account_id: '101',
      opening_date: '2026-12-01',
      remarks: 'ok',
    });

    const editLine = getOpeningStockLineDefaultValues({
      item: 42,
      entered_quantity: 12,
      entered_uom: 2,
      unit_cost: 9.5,
      bin: 7,
      batch: 9,
      remarks: 'note',
    });
    expect(editLine).toEqual({
      item_id: '42',
      quantity: 12,
      entered_uom_id: '2',
      unit_cost: 9.5,
      bin_id: '7',
      batch_id: '9',
      remarks: 'note',
    });
  });
});
