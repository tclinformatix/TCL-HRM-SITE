import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, isErpPath, DROPDOWN_REGISTRY, FEATURE_KEYS } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { STOCK_TRANSFER_CONFIG } from '../config/module.config';
import { STOCK_TRANSFER_DETAIL_CONFIG } from '../config/detail.config';
import {
  STOCK_TRANSFER_CREATE_SCHEMA,
  STOCK_TRANSFER_EDIT_SCHEMA,
  STOCK_TRANSFER_LINE_SCHEMA,
  createStockTransferLineSchema,
  STOCK_TRANSFER_REVERSE_SCHEMA,
} from '../config/form.config';
import {
  stockTransferApi,
  STOCK_TRANSFER_BASE_PATH,
  STOCK_TRANSFER_UTILS_URL,
  STOCK_TRANSFER_EXPORT_PDF_URL,
} from '../utils/stockTransferApi';

describe('Stock Transfer Module (PR 3C)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(STOCK_TRANSFER_CONFIG);

  testCrudApi(stockTransferApi, {
    basePath: STOCK_TRANSFER_BASE_PATH,
    utilsBasePath: STOCK_TRANSFER_UTILS_URL,
    client: erpHttp,
    updateMethod: 'patch',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(STOCK_TRANSFER_CREATE_SCHEMA, {
    validPayload: {
      destination_warehouse_id: '6',
      is_project_store: false,
      requisition_id: '',
      source_warehouse_id: '2',
      transfer_date: '2026-12-01',
      reason: 'Replenish site store',
    },
    invalidCases: [
      {
        description: 'same source and destination warehouse',
        payload: {
          destination_warehouse_id: '6',
          is_project_store: false,
          source_warehouse_id: '6',
          transfer_date: '2026-12-01',
        },
        expectedPath: 'source_warehouse_id',
      },
      {
        description: 'project store destination without requisition_id',
        payload: {
          destination_warehouse_id: '6',
          is_project_store: true,
          requisition_id: '',
          source_warehouse_id: '2',
          transfer_date: '2026-12-01',
        },
        expectedPath: 'requisition_id',
      },
    ],
  });

  testZodSchema(STOCK_TRANSFER_EDIT_SCHEMA, {
    validPayload: {
      source_warehouse_id: '2',
      destination_warehouse_id: '6',
      transfer_date: '2026-12-01',
    },
    invalidCases: [
      {
        description: 'same source and destination on edit',
        payload: {
          source_warehouse_id: '6',
          destination_warehouse_id: '6',
          transfer_date: '2026-12-01',
        },
        expectedPath: 'destination_warehouse_id',
      },
    ],
  });

  testZodSchema(STOCK_TRANSFER_LINE_SCHEMA, {
    validPayload: {
      item_id: '42',
      quantity: 10,
      entered_uom_id: '1',
      source_bin_id: '2',
      destination_bin_id: '5',
      batch_id: '8',
    },
    invalidCases: [
      {
        description: 'missing item_id',
        payload: { item_id: '', quantity: 5 },
        expectedPath: 'item_id',
      },
      {
        description: 'non-positive quantity',
        payload: { item_id: '42', quantity: 0 },
        expectedPath: 'quantity',
      },
    ],
  });

  testZodSchema(STOCK_TRANSFER_REVERSE_SCHEMA, {
    validPayload: { reversal_reason: 'Returned due to site reschedule' },
    invalidCases: [
      {
        description: 'blank reversal_reason',
        payload: { reversal_reason: ' ' },
        expectedPath: 'reversal_reason',
      },
    ],
  });

  it('enforces ATP limit in createStockTransferLineSchema', () => {
    const bounded = createStockTransferLineSchema({ maxAtp: 15 });
    expect(bounded.safeParse({ item_id: '42', quantity: 15 }).success).toBe(true);
    const over = bounded.safeParse({ item_id: '42', quantity: 16 });
    expect(over.success).toBe(false);
    expect(over.error.issues[0].path).toEqual(['quantity']);
  });

  it('calls requisition seeding, line CRUD, workflow, PDF export, and history via erpHttp', async () => {
    expect(isErpPath(STOCK_TRANSFER_BASE_PATH)).toBe(true);
    expect(STOCK_TRANSFER_CONFIG.featureKey).toBe(FEATURE_KEYS.STOCK_TRANSFER);
    expect(STOCK_TRANSFER_CONFIG.modelName).toBe('Stock Transfer');
    expect(STOCK_TRANSFER_DETAIL_CONFIG.guideId).toBe('stock-transfer/detail');
    expect(stockTransferApi.pdfPreviewSource).toBe('stock-transfer');

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});
    const patchSpy = vi.spyOn(erpHttp, 'patch').mockResolvedValue({});
    const deleteSpy = vi.spyOn(erpHttp, 'delete').mockResolvedValue(null);

    await stockTransferApi.getUtils(1, '2', '42', {
      destinationWarehouseId: '6',
      requisitionId: '18',
    });
    expect(getSpy).toHaveBeenCalledWith(STOCK_TRANSFER_UTILS_URL, {
      params: expect.objectContaining({
        company_id: 1,
        warehouse_id: '2',
        item_id: '42',
        destination_warehouse_id: '6',
        requisitions: 'true',
        requisition_id: '18',
        requisition_lines: 'true',
      }),
    });

    await stockTransferApi.createFromRequisition({ requisition_id: '18' });
    expect(postSpy).toHaveBeenCalledWith(`${STOCK_TRANSFER_BASE_PATH}/create-from-requisition/`, {
      requisition_id: '18',
    });

    await stockTransferApi.byRequisition('18');
    expect(getSpy).toHaveBeenCalledWith(`${STOCK_TRANSFER_BASE_PATH}/by-requisition/`, {
      params: { requisition_id: '18' },
    });

    await stockTransferApi.getLines(30, 20, 1, 'wire');
    expect(getSpy).toHaveBeenCalledWith(`${STOCK_TRANSFER_BASE_PATH}/30/fetch-lines/`, {
      params: { page_size: 20, page: 1, search: 'wire' },
    });

    await stockTransferApi.addLine(30, { item_id: '42', quantity: 5 });
    await stockTransferApi.updateLine(30, 4, { quantity: 7 });
    await stockTransferApi.deleteLine(30, 4);
    expect(postSpy).toHaveBeenCalledWith(`${STOCK_TRANSFER_BASE_PATH}/30/lines/add/`, {
      item_id: '42',
      quantity: 5,
    });
    expect(patchSpy).toHaveBeenCalledWith(`${STOCK_TRANSFER_BASE_PATH}/30/lines/4/update/`, {
      quantity: 7,
    });
    expect(deleteSpy).toHaveBeenCalledWith(`${STOCK_TRANSFER_BASE_PATH}/30/lines/4/delete/`);

    await stockTransferApi.submit(30);
    await stockTransferApi.reject(30, 'Destination full');
    await stockTransferApi.reverse(30, 'Canceled shipment');
    expect(postSpy).toHaveBeenCalledWith(`${STOCK_TRANSFER_BASE_PATH}/30/submit-approval/`, {});
    expect(postSpy).toHaveBeenCalledWith(`${STOCK_TRANSFER_BASE_PATH}/30/reject/`, {
      rejection_reason: 'Destination full',
    });
    expect(postSpy).toHaveBeenCalledWith(`${STOCK_TRANSFER_BASE_PATH}/30/reverse/`, {
      reversal_reason: 'Canceled shipment',
    });

    await stockTransferApi.exportPdf(30);
    expect(getSpy).toHaveBeenCalledWith(STOCK_TRANSFER_EXPORT_PDF_URL, {
      params: { transfer_id: 30 },
      responseType: 'blob',
      rawResponse: true,
    });
  });

  it('verifies Stock Transfer MetadataBuilder dropdown contracts', () => {
    expect(DROPDOWN_REGISTRY.erp_inv_transfer_req).toMatchObject({
      apiKey: 'requisitions',
      requiredDependencies: ['destination_warehouse_id'],
      optionalDependencies: { destination_warehouse_id: 'destination_warehouse_id' },
    });
    expect(DROPDOWN_REGISTRY.erp_inv_transfer_item).toMatchObject({
      apiKey: 'items',
      searchParam: 'item_search',
      pageParam: 'items_page',
      requiredDependencies: ['warehouse_id'],
    });
  });
});
