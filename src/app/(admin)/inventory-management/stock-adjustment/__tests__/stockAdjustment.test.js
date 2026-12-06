import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, isErpPath, DROPDOWN_REGISTRY, FEATURE_KEYS } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { STOCK_ADJUSTMENT_CONFIG } from '../config/module.config';
import { STOCK_ADJUSTMENT_DETAIL_CONFIG } from '../config/detail.config';
import {
  STOCK_ADJUSTMENT_SCHEMA,
  STOCK_ADJUSTMENT_LINE_SCHEMA,
  STOCK_ADJUSTMENT_REVERSE_SCHEMA,
} from '../config/form.config';
import { reasonVariant } from '../hooks/useStockAdjustmentTableConfig';
import {
  stockAdjustmentApi,
  STOCK_ADJUSTMENT_BASE_PATH,
  STOCK_ADJUSTMENT_UTILS_URL,
  STOCK_ADJUSTMENT_EXPORT_PDF_URL,
} from '../utils/stockAdjustmentApi';

describe('Stock Adjustment Module (PR 3C)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(STOCK_ADJUSTMENT_CONFIG);

  testCrudApi(stockAdjustmentApi, {
    basePath: STOCK_ADJUSTMENT_BASE_PATH,
    utilsBasePath: STOCK_ADJUSTMENT_UTILS_URL,
    client: erpHttp,
    updateMethod: 'patch',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(STOCK_ADJUSTMENT_SCHEMA, {
    validPayload: {
      warehouse_id: '4',
      cost_center_id: '2',
      adjustment_date: '2026-12-01',
      reason_code: 'DAMAGE',
      reason: 'Water seepage damaged 5 cement bags',
      remarks: 'Verified by storekeeper',
    },
    invalidCases: [
      {
        description: 'missing warehouse_id',
        payload: {
          warehouse_id: '',
          adjustment_date: '2026-12-01',
          reason_code: 'DAMAGE',
          reason: 'Damaged',
        },
        expectedPath: 'warehouse_id',
      },
      {
        description: 'missing reason_code',
        payload: {
          warehouse_id: '4',
          adjustment_date: '2026-12-01',
          reason_code: '',
          reason: 'Damaged',
        },
        expectedPath: 'reason_code',
      },
      {
        description: 'missing reason details',
        payload: {
          warehouse_id: '4',
          adjustment_date: '2026-12-01',
          reason_code: 'DAMAGE',
          reason: '',
        },
        expectedPath: 'reason',
      },
    ],
  });

  testZodSchema(STOCK_ADJUSTMENT_LINE_SCHEMA, {
    validPayload: {
      item_id: '12',
      direction: 'IN',
      quantity: 5,
      unit_cost: 420,
      entered_uom_id: '1',
      bin_id: '3',
      batch_id: '',
      remarks: 'Found during audit',
    },
    invalidCases: [
      {
        description: 'missing item_id',
        payload: { item_id: '', direction: 'OUT', quantity: 5 },
        expectedPath: 'item_id',
      },
      {
        description: 'non-positive quantity',
        payload: { item_id: '12', direction: 'OUT', quantity: 0 },
        expectedPath: 'quantity',
      },
      {
        description: 'missing positive unit_cost for Write-on (IN)',
        payload: { item_id: '12', direction: 'IN', quantity: 5, unit_cost: 0 },
        expectedPath: 'unit_cost',
      },
    ],
  });

  testZodSchema(STOCK_ADJUSTMENT_REVERSE_SCHEMA, {
    validPayload: { reversal_reason: 'Incorrect warehouse selected' },
    invalidCases: [
      {
        description: 'blank reversal_reason',
        payload: { reversal_reason: '  ' },
        expectedPath: 'reversal_reason',
      },
    ],
  });

  it('allows Write-off (OUT) lines without unit_cost and preserves reasonVariant export', () => {
    const outParse = STOCK_ADJUSTMENT_LINE_SCHEMA.safeParse({
      item_id: '12',
      direction: 'OUT',
      quantity: 4,
      unit_cost: '',
    });
    expect(outParse.success).toBe(true);

    expect(reasonVariant('THEFT')).toBe('danger');
    expect(reasonVariant('DAMAGE')).toBe('danger');
    expect(reasonVariant('FOUND_STOCK')).toBe('success');
    expect(reasonVariant('COUNT_VARIANCE')).toBe('secondary');
  });

  it('routes adjustment endpoints via erpHttp including lines, workflow, PDF export, and history', async () => {
    expect(isErpPath(STOCK_ADJUSTMENT_BASE_PATH)).toBe(true);
    expect(STOCK_ADJUSTMENT_CONFIG.featureKey).toBe(FEATURE_KEYS.STOCK_ADJUSTMENT);
    expect(STOCK_ADJUSTMENT_CONFIG.modelName).toBe('Stock Adjustment');
    expect(STOCK_ADJUSTMENT_DETAIL_CONFIG.guideId).toBe('stock-adjustment/detail');
    expect(stockAdjustmentApi.pdfPreviewSource).toBe('stock-adjustment');

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});
    const patchSpy = vi.spyOn(erpHttp, 'patch').mockResolvedValue({});
    const deleteSpy = vi.spyOn(erpHttp, 'delete').mockResolvedValue(null);

    await stockAdjustmentApi.getLines(25, 20, 2, 'steel');
    expect(getSpy).toHaveBeenCalledWith(`${STOCK_ADJUSTMENT_BASE_PATH}/25/fetch-lines/`, {
      params: { page_size: 20, page: 2, search: 'steel' },
    });

    await stockAdjustmentApi.addLine(25, { item_id: '12', direction: 'OUT', quantity: 2 });
    expect(postSpy).toHaveBeenCalledWith(`${STOCK_ADJUSTMENT_BASE_PATH}/25/lines/add/`, {
      item_id: '12',
      direction: 'OUT',
      quantity: 2,
    });

    await stockAdjustmentApi.updateLine(25, 9, { quantity: 3 });
    expect(patchSpy).toHaveBeenCalledWith(`${STOCK_ADJUSTMENT_BASE_PATH}/25/lines/9/update/`, {
      quantity: 3,
    });

    await stockAdjustmentApi.deleteLine(25, 9);
    expect(deleteSpy).toHaveBeenCalledWith(`${STOCK_ADJUSTMENT_BASE_PATH}/25/lines/9/delete/`);

    await stockAdjustmentApi.submit(25);
    await stockAdjustmentApi.reject(25, 'Unverified count');
    await stockAdjustmentApi.reverse(25, 'Posted in error');
    expect(postSpy).toHaveBeenCalledWith(`${STOCK_ADJUSTMENT_BASE_PATH}/25/submit-approval/`, {});
    expect(postSpy).toHaveBeenCalledWith(`${STOCK_ADJUSTMENT_BASE_PATH}/25/reject/`, {
      rejection_reason: 'Unverified count',
    });
    expect(postSpy).toHaveBeenCalledWith(`${STOCK_ADJUSTMENT_BASE_PATH}/25/reverse/`, {
      reversal_reason: 'Posted in error',
    });

    await stockAdjustmentApi.exportPdf(25);
    expect(getSpy).toHaveBeenCalledWith(STOCK_ADJUSTMENT_EXPORT_PDF_URL, {
      params: { adjustment_id: 25 },
      responseType: 'blob',
      rawResponse: true,
    });

    await stockAdjustmentApi.getHistory(25);
    await stockAdjustmentApi.getModelHistory({ company_id: 1 });
    await stockAdjustmentApi.getLineHistory(9);
    await stockAdjustmentApi.getLineModelHistory({ company_id: 1 });
    expect(getSpy).toHaveBeenCalledWith(`${STOCK_ADJUSTMENT_BASE_PATH}/25/get-history/`);
    expect(getSpy).toHaveBeenCalledWith(`${STOCK_ADJUSTMENT_BASE_PATH}/get-model-history/`, {
      params: { company_id: 1 },
    });
  });

  it('verifies Stock Adjustment MetadataBuilder dropdown contracts', () => {
    expect(DROPDOWN_REGISTRY.erp_inv_adj_bin).toMatchObject({
      apiKey: 'bin_location',
      responseKey: 'bin_location',
      searchParam: 'bin_location_search',
      pageParam: 'bin_location_page',
      requiredDependencies: ['warehouse_id'],
    });
    expect(DROPDOWN_REGISTRY.erp_inv_adj_available_item).toMatchObject({
      apiKey: 'available_items',
      responseKey: 'available_items',
      requiredDependencies: ['warehouse_id'],
    });
    expect(DROPDOWN_REGISTRY.erp_inv_adj_status).toMatchObject({
      isStatic: true,
      responseKey: 'stock_adjustment_status',
      queryParamKey: 'status',
    });
    expect(DROPDOWN_REGISTRY.erp_inv_adj_reason).toMatchObject({
      isStatic: true,
      responseKey: 'stock_adjustment_reason',
      queryParamKey: 'reason_code',
    });
  });
});
