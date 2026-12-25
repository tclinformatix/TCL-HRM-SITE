import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, isErpPath, DROPDOWN_REGISTRY, FEATURE_KEYS } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { MANAGE_METERIALS_RECEIVED_CONFIG } from '../config/module.config';
import { GRN_DETAIL_CONFIG } from '../config/detail.config';
import {
  GRN_HEADER_CREATE_SCHEMA,
  GRN_GENERAL_CREATE_SCHEMA,
  GRN_HEADER_EDIT_SCHEMA,
  GRN_LINE_EDIT_SCHEMA,
  GRN_REVERSE_SCHEMA,
  createGrnEditSchema,
} from '../config/form.config';
import {
  grnApi,
  grnBulkApi,
  GRN_BULK_SPECS,
  GRN_BASE_PATH,
  GRN_UTILS_URL,
  GRN_BULK_BASE_PATH,
  GRN_EXPORT_PDF_URL,
} from '../utils/grnApi';

describe('Manage Materials Received (GRN) Module (PR 3B)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(MANAGE_METERIALS_RECEIVED_CONFIG);

  testCrudApi(grnApi, {
    basePath: GRN_BASE_PATH,
    utilsBasePath: GRN_UTILS_URL,
    client: erpHttp,
    updateMethod: 'patch',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(GRN_HEADER_CREATE_SCHEMA, {
    validPayload: {
      purchase_order_id: '15',
      warehouse_id: '3',
      challan_no: 'CH-1001',
      settlement_mode: 'SUPPLIER',
      receive_date: '2026-12-05',
      transport_cost_currency_id: '1',
      remarks: 'Delivered in full',
    },
    invalidCases: [
      {
        description: 'missing purchase_order_id',
        payload: {
          purchase_order_id: '',
          warehouse_id: '3',
          challan_no: 'CH-1001',
          settlement_mode: 'SUPPLIER',
          receive_date: '2026-12-05',
          transport_cost_currency_id: '1',
        },
        expectedPath: 'purchase_order_id',
      },
      {
        description: 'missing challan_no on supplier-settled PO',
        payload: {
          purchase_order_id: '15',
          warehouse_id: '3',
          challan_no: '',
          settlement_mode: 'SUPPLIER',
          receive_date: '2026-12-05',
          transport_cost_currency_id: '1',
        },
        expectedPath: 'challan_no',
      },
      {
        description: 'missing transport_cost_currency_id',
        payload: {
          purchase_order_id: '15',
          warehouse_id: '3',
          challan_no: 'CH-1001',
          settlement_mode: 'SUPPLIER',
          receive_date: '2026-12-05',
          transport_cost_currency_id: '',
        },
        expectedPath: 'transport_cost_currency_id',
      },
    ],
  });

  testZodSchema(GRN_GENERAL_CREATE_SCHEMA, {
    validPayload: {
      requisition_id: '77',
      warehouse_id: '3',
      receive_date: '2026-12-05',
      remarks: 'Direct stationery purchase',
    },
    invalidCases: [
      {
        description: 'missing requisition_id',
        payload: { requisition_id: '', warehouse_id: '3', receive_date: '2026-12-05' },
        expectedPath: 'requisition_id',
      },
      {
        description: 'missing warehouse_id',
        payload: { requisition_id: '77', warehouse_id: '', receive_date: '2026-12-05' },
        expectedPath: 'warehouse_id',
      },
    ],
  });

  testZodSchema(GRN_HEADER_EDIT_SCHEMA, {
    validPayload: {
      challan_no: 'CH-2002',
      receive_date: '2026-12-05',
      warehouse_id: '3',
      transport_cost_currency_id: '1',
      remarks: '',
    },
    invalidCases: [
      {
        description: 'missing challan_no when required',
        payload: { challan_no: '', receive_date: '2026-12-05', warehouse_id: '3' },
        expectedPath: 'challan_no',
      },
    ],
  });

  testZodSchema(GRN_LINE_EDIT_SCHEMA, {
    validPayload: {
      received_quantity: 10,
      challan_quantity: 10,
      transport_cost: 250,
      load_unload_cost: 50,
      remarks: 'Checked',
    },
    invalidCases: [
      {
        description: 'non-positive received_quantity',
        payload: { received_quantity: 0, transport_cost: 0, load_unload_cost: 0 },
        expectedPath: 'received_quantity',
      },
      {
        description: 'negative transport_cost',
        payload: { received_quantity: 5, transport_cost: -10, load_unload_cost: 0 },
        expectedPath: 'transport_cost',
      },
    ],
  });

  testZodSchema(GRN_REVERSE_SCHEMA, {
    validPayload: { reversal_reason: 'Supplier recalled faulty lot' },
    invalidCases: [
      {
        description: 'blank reversal_reason',
        payload: { reversal_reason: '' },
        expectedPath: 'reversal_reason',
      },
    ],
  });

  it('allows empty challan_no for employee-settled PO and non-challan edit schemas', () => {
    const employeeResult = GRN_HEADER_CREATE_SCHEMA.safeParse({
      purchase_order_id: '15',
      warehouse_id: '3',
      challan_no: '',
      settlement_mode: 'EMPLOYEE',
      receive_date: '2026-12-05',
      transport_cost_currency_id: '1',
    });
    expect(employeeResult.success).toBe(true);

    const optionalChallanSchema = createGrnEditSchema({ requireChallan: false });
    expect(
      optionalChallanSchema.safeParse({
        challan_no: '',
        receive_date: '2026-12-05',
        warehouse_id: '3',
      }).success
    ).toBe(true);
  });

  it('calls System B lookups, custom GRN endpoints, PDF export, and bulk submit', async () => {
    expect(isErpPath(GRN_BASE_PATH)).toBe(true);
    expect(MANAGE_METERIALS_RECEIVED_CONFIG.featureKey).toBe(
      FEATURE_KEYS.MANAGE_METERIALS_RECEIVED
    );
    expect(MANAGE_METERIALS_RECEIVED_CONFIG.modelName).toBe('Goods Receipt Note');
    expect(GRN_DETAIL_CONFIG.guideId).toBe('manage-meterials-received/detail');

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});
    const patchSpy = vi.spyOn(erpHttp, 'patch').mockResolvedValue({});
    const deleteSpy = vi.spyOn(erpHttp, 'delete').mockResolvedValue(null);

    await grnApi.lookups.purchaseOrders({ company_id: 1, context: 'filter', search: 'PO' });
    await grnApi.lookups.requisitions({ company_id: 1, context: 'filter' });
    await grnApi.lookups.suppliers({ company_id: 1, context: 'filter' });

    expect(getSpy).toHaveBeenCalledWith(
      `${GRN_BASE_PATH}/lookups/purchase-orders/`,
      expect.objectContaining({ params: expect.objectContaining({ company_id: 1, context: 'filter', page: 1 }) })
    );
    expect(getSpy).toHaveBeenCalledWith(
      `${GRN_BASE_PATH}/lookups/requisitions/`,
      expect.objectContaining({ params: expect.objectContaining({ company_id: 1, context: 'filter', page: 1 }) })
    );
    expect(getSpy).toHaveBeenCalledWith(
      `${GRN_BASE_PATH}/lookups/suppliers/`,
      expect.objectContaining({ params: expect.objectContaining({ company_id: 1, context: 'filter', page: 1 }) })
    );

    await grnApi.getUtils(1, '15');
    expect(getSpy).toHaveBeenCalledWith(
      GRN_UTILS_URL,
      expect.objectContaining({
        params: expect.objectContaining({
          company_id: 1,
          po_id: '15',
          purchase_orders: 'true',
          po_lines: 'true',
        }),
      })
    );

    await grnApi.getTransportRate(1, 2, '2026-12-05');
    expect(getSpy).toHaveBeenCalledWith(`${GRN_BASE_PATH}/transport-rate/`, {
      params: { company_id: 1, currency_id: 2, receive_date: '2026-12-05' },
    });

    await grnApi.createFromRequisition({ requisition_id: '77', warehouse_id: '3' });
    expect(postSpy).toHaveBeenCalledWith(`${GRN_BASE_PATH}/create-from-requisition/`, {
      requisition_id: '77',
      warehouse_id: '3',
    });

    await grnApi.getMaterialIssues(21);
    expect(getSpy).toHaveBeenCalledWith(`${GRN_BASE_PATH}/21/material-issues/`);

    await grnApi.updateLineItem(21, 5, { received_quantity: 9 });
    expect(patchSpy).toHaveBeenCalledWith(`${GRN_BASE_PATH}/21/lines/5/update/`, {
      received_quantity: 9,
    });
    await grnApi.updateLineItem(21, null, { remarks: 'header' });
    expect(patchSpy).toHaveBeenCalledWith(`${GRN_BASE_PATH}/21/update/`, { remarks: 'header' });

    await grnApi.deleteLineItem(21, 5);
    expect(deleteSpy).toHaveBeenCalledWith(`${GRN_BASE_PATH}/21/lines/5/delete/`);

    await grnApi.submit(21);
    await grnApi.reject(21, 'Damaged goods');
    await grnApi.reverse(21, 'Wrong PO');
    expect(postSpy).toHaveBeenCalledWith(`${GRN_BASE_PATH}/21/submit-approval/`, {});
    expect(postSpy).toHaveBeenCalledWith(`${GRN_BASE_PATH}/21/reject/`, {
      rejection_reason: 'Damaged goods',
    });
    expect(postSpy).toHaveBeenCalledWith(`${GRN_BASE_PATH}/21/reverse/`, {
      reversal_reason: 'Wrong PO',
    });

    await grnApi.exportPdf(21);
    expect(getSpy).toHaveBeenCalledWith(GRN_EXPORT_PDF_URL, {
      params: { grn_id: 21 },
      responseType: 'blob',
      rawResponse: true,
    });

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, headers: new Headers(), json: async () => ({ submitted: 2 }) });

    await grnBulkApi.bulkSubmit({
      companyId: '1',
      spec: GRN_BULK_SPECS.purchaseOrder,
      ids: [101, 102],
    });
    expect(GRN_BULK_SPECS).toEqual({ purchaseOrder: 'grn-po', requisition: 'grn-requisition' });
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining(`${GRN_BULK_BASE_PATH}/bulk-submit/`),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ company_id: '1', spec: 'grn-po', ids: [101, 102] }),
      })
    );
  });

  it('verifies GRN dropdown registry contracts', () => {
    expect(DROPDOWN_REGISTRY.erp_inv_grn_po_lookup.protocol).toBe('lookup');
    expect(DROPDOWN_REGISTRY.erp_inv_grn_req_lookup.protocol).toBe('lookup');
    expect(DROPDOWN_REGISTRY.erp_inv_grn_supplier_lookup.protocol).toBe('lookup');
    expect(DROPDOWN_REGISTRY.erp_inv_grn_warehouse).toMatchObject({
      apiKey: 'warehouse',
      pageParam: 'warehouse_page',
      searchParam: 'warehouse_search',
    });
    expect(DROPDOWN_REGISTRY.erp_inv_currency).toMatchObject({
      apiKey: 'currency',
      pageParam: 'currency_page',
      searchParam: 'currency_search',
    });
    expect(DROPDOWN_REGISTRY.erp_inv_grn_req_general).toMatchObject({
      apiKey: 'requisitions_general',
      pageParam: 'requisitions_general_page',
    });
  });
});
