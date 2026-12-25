import { describe, it, expect, vi, afterEach } from 'vitest';
import { DROPDOWN_REGISTRY, FEATURE_KEYS, erpHttp, isErpPath } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { todayDhaka } from '@/utils/dhakaDate';
import { PURCHASE_ORDER_CONFIG } from '../config/module.config';
import { PURCHASE_ORDER_DETAIL_CONFIG } from '../config/detail.config';
import {
  ASSIGN_SUPPLIER_SCHEMA,
  CREATE_PO_SCHEMA,
  EDIT_PO_SCHEMA,
  SETTLE_EMPLOYEE,
  SETTLE_SUPPLIER,
  toCreatePoPayload,
  toEditPoPayload,
} from '../config/form.config';
import {
  PO_BASE_PATH,
  PO_EXCEL_EXPORT_PATH,
  PO_LINE_ITEMS_BASE_PATH,
  PO_PDF_EXPORT_PATH,
  PO_REQUISITION_LIST_UTILS_PATH,
  PO_UTILS_PATH,
  fetchAllPoUtilsBlock,
  normalizePoDetail,
  purchaseOrderApi,
} from '../utils/purchaseOrderApi';

const futureDate = (() => {
  const d = new Date(`${todayDhaka()}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 5);
  return d.toISOString().slice(0, 10);
})();

const baseValidDirectPo = {
  po_creation_type: 'direct',
  settlement_mode: SETTLE_SUPPLIER,
  supplier_id: 'sup-1',
  expected_delivery_date: futureDate,
  delivery_address: 'Dhaka Central Store',
  purchase_currency_id: '1',
  exchange_currency_id: '1',
  exchange_rate: '1.000',
  default_value_added_tax_percentage: '15.000',
  default_advance_income_tax_percentage: '5.000',
  terms_and_conditions_id: '4',
  terms_and_conditions_text: '<p>Standard delivery terms apply.</p>',
  shop_bills: [],
  adjustments: [],
  line_items: [
    {
      checked: true,
      item_id: 'item-1',
      order_unit_id: 'uom-1',
      ordered_quantity: '10',
      unit_price: '100',
      value_added_tax_percentage: '15.000',
      advance_income_tax_percentage: '5.000',
      discount_amount: '0.000',
    },
  ],
};

describe('Purchase Order Module (PR 4B)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(PURCHASE_ORDER_CONFIG);

  testCrudApi(purchaseOrderApi, {
    basePath: PO_BASE_PATH,
    utilsBasePath: PO_UTILS_PATH,
    client: erpHttp,
    updateMethod: 'patch',
    methods: ['get', 'getById', 'create', 'update', 'getUtils'],
  });

  testZodSchema(CREATE_PO_SCHEMA, {
    validPayload: baseValidDirectPo,
    invalidCases: [
      {
        description: 'empty po_creation_type',
        payload: { ...baseValidDirectPo, po_creation_type: '' },
        expectedPath: 'po_creation_type',
      },
      {
        description: 'missing supplier on SUPPLIER-settled direct PO',
        payload: { ...baseValidDirectPo, supplier_id: '' },
        expectedPath: 'supplier_id',
      },
      {
        description: 'employee-settled PO missing employee and shop bills',
        payload: {
          ...baseValidDirectPo,
          settlement_mode: SETTLE_EMPLOYEE,
          supplier_id: '',
          settlement_employee_id: '',
          shop_bills: [],
        },
        expectedPath: 'settlement_employee_id',
      },
      {
        description: 'empty HTML terms body',
        payload: {
          ...baseValidDirectPo,
          terms_and_conditions_text: '<p>   </p>',
        },
        expectedPath: 'terms_and_conditions_text',
      },
      {
        description: 'line discount exceeding gross amount',
        payload: {
          ...baseValidDirectPo,
          line_items: [
            {
              ...baseValidDirectPo.line_items[0],
              ordered_quantity: '2',
              unit_price: '50',
              discount_amount: '150',
            },
          ],
        },
        expectedPath: 'line_items.0.discount_amount',
      },
    ],
  });

  testZodSchema(EDIT_PO_SCHEMA, {
    validPayload: {
      supplier_id: 'sup-1',
      terms_and_conditions_id: '4',
      terms_and_conditions_text: '<p>Updated terms</p>',
      expected_delivery_date: futureDate,
      purchase_currency_id: '1',
      exchange_currency_id: '1',
      exchange_rate: '1.000',
      default_value_added_tax_percentage: '15.000',
      default_advance_income_tax_percentage: '5.000',
      adjustments: [],
    },
    invalidCases: [
      {
        description: 'empty terms HTML on edit',
        payload: {
          terms_and_conditions_text: '<p></p>',
          expected_delivery_date: futureDate,
          purchase_currency_id: '1',
          exchange_currency_id: '1',
          exchange_rate: '1.000',
        },
        expectedPath: 'terms_and_conditions_text',
      },
    ],
  });

  testZodSchema(ASSIGN_SUPPLIER_SCHEMA, {
    validPayload: { supplier_id: 'sup-9' },
    invalidCases: [
      {
        description: 'blank supplier_id',
        payload: { supplier_id: '' },
        expectedPath: 'supplier_id',
      },
    ],
  });

  it('registers ERP metadata, 12 dropdown keys, paginated utils, requisition_lines=true, settlement, traces, and exports', async () => {
    expect(isErpPath(PO_BASE_PATH)).toBe(true);
    expect(PURCHASE_ORDER_CONFIG.featureKey).toBe(FEATURE_KEYS.PURCHASE_ORDER);
    expect(PURCHASE_ORDER_CONFIG.isHrm).toBe(false);
    expect(PURCHASE_ORDER_DETAIL_CONFIG.guideId).toBe('purchase-order/detail');

    for (const key of [
      'erp_proc_po_status',
      'erp_proc_po_supplier',
      'erp_proc_po_rfq',
      'erp_proc_po_raised',
      'erp_proc_po_creation_type',
      'erp_proc_po_settlement_mode',
      'erp_proc_po_employee',
      'erp_proc_po_currency',
      'erp_proc_po_terms',
      'erp_proc_po_item',
      'erp_proc_po_uom',
      'erp_proc_po_requisition',
    ]) {
      expect(DROPDOWN_REGISTRY[key], `missing ${key}`).toBeDefined();
    }

    const draftNormalized = normalizePoDetail({
      data: { id: 'po-1', status: 'DRAFT' },
    });
    expect(draftNormalized.can_edit).toBe(true);
    const rejectedNormalized = normalizePoDetail({
      data: { id: 'po-2', status: 'REJECTED' },
    });
    expect(rejectedNormalized.can_edit).toBe(true);
    const approvedNormalized = normalizePoDetail({
      data: { id: 'po-3', status: 'APPROVED' },
    });
    expect(approvedNormalized.can_edit).toBe(false);

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});
    const patchSpy = vi.spyOn(erpHttp, 'patch').mockResolvedValue({});
    const deleteSpy = vi.spyOn(erpHttp, 'delete').mockResolvedValue(null);
    const blobSpy = vi.spyOn(erpHttp, 'blob').mockResolvedValue(new Blob());

    // Automatic requisition_lines=true flag when source id + po_creation_type provided
    await purchaseOrderApi.getUtils({
      companyId: 'c1',
      poCreationType: 'from_raised_po',
      raisedForPoId: '42',
    });
    expect(getSpy).toHaveBeenCalledWith(
      PO_UTILS_PATH,
      expect.objectContaining({
        params: expect.objectContaining({
          company_id: 'c1',
          po_creation_type: 'from_raised_po',
          raised_for_po_id: '42',
          requisition_lines: 'true',
        }),
      })
    );

    await purchaseOrderApi.getRequisitionList({
      companyId: 'c1',
      search: 'REQ',
      poCreationType: 'from_requisition',
    });
    expect(getSpy).toHaveBeenCalledWith(
      PO_REQUISITION_LIST_UTILS_PATH,
      expect.objectContaining({
        params: expect.objectContaining({
          company_id: 'c1',
          search: 'REQ',
          po_creation_type: 'from_requisition',
        }),
      })
    );

    // Paginated block helper
    getSpy
      .mockResolvedValueOnce({
        items: { results: [{ id: 'i1', name: 'Steel' }], next: 'p=2' },
      })
      .mockResolvedValueOnce({
        items: { results: [{ id: 'i2', name: 'Cement' }], next: null },
      });
    const allItems = await fetchAllPoUtilsBlock('c1', 'items');
    expect(allItems).toHaveLength(2);

    // Lifecycle, traces, shop bills, local shop quick-create, exports & line-items
    await purchaseOrderApi.submit('po-1');
    expect(postSpy).toHaveBeenCalledWith(`${PO_BASE_PATH}/po-1/submit/`);

    await purchaseOrderApi.resubmit('po-1');
    expect(postSpy).toHaveBeenCalledWith(`${PO_BASE_PATH}/po-1/submit/`);

    await purchaseOrderApi.cancel('po-1');
    expect(postSpy).toHaveBeenCalledWith(`${PO_BASE_PATH}/po-1/cancel/`);

    await purchaseOrderApi.assignSupplier('po-1', { supplier_id: 'sup-2' });
    expect(postSpy).toHaveBeenCalledWith(`${PO_BASE_PATH}/po-1/assign-supplier/`, {
      supplier_id: 'sup-2',
    });

    await purchaseOrderApi.addShopBill('po-1', {
      supplier_id: 'shop-1',
      challan_no: 'CH-1',
    });
    expect(postSpy).toHaveBeenCalledWith(`${PO_BASE_PATH}/po-1/shop-bills/add/`, {
      supplier_id: 'shop-1',
      challan_no: 'CH-1',
    });

    await purchaseOrderApi.updateShopBill('po-1', 'sb-1', { challan_no: 'CH-2' });
    expect(patchSpy).toHaveBeenCalledWith(
      `${PO_BASE_PATH}/po-1/shop-bills/sb-1/update/`,
      { challan_no: 'CH-2' }
    );

    await purchaseOrderApi.deleteShopBill('po-1', 'sb-1');
    expect(deleteSpy).toHaveBeenCalledWith(
      `${PO_BASE_PATH}/po-1/shop-bills/sb-1/delete/`
    );

    await purchaseOrderApi.getEmployeeSettlement('po-1');
    expect(getSpy).toHaveBeenCalledWith(
      `${PO_BASE_PATH}/po-1/employee-settlement/`
    );

    await purchaseOrderApi.getAccountingSummary('po-1');
    expect(getSpy).toHaveBeenCalledWith(
      `${PO_BASE_PATH}/po-1/accounting-summary/`
    );

    await purchaseOrderApi.getBudgetComparison('po-1');
    expect(getSpy).toHaveBeenCalledWith(
      `${PO_BASE_PATH}/po-1/budget-comparison/`
    );

    await purchaseOrderApi.getMaterialIssues('po-1');
    expect(getSpy).toHaveBeenCalledWith(`${PO_BASE_PATH}/po-1/material-issues/`);

    await purchaseOrderApi.getStockTransfers('po-1');
    expect(getSpy).toHaveBeenCalledWith(`${PO_BASE_PATH}/po-1/stock-transfers/`);

    await purchaseOrderApi.getItemPriceHistory({
      itemId: 'item-1',
      excludePoId: 'po-1',
      limit: 10,
    });
    expect(getSpy).toHaveBeenCalledWith(
      '/api/procurement/utils/item/price-history/',
      expect.objectContaining({
        params: { item_id: 'item-1', exclude_po_id: 'po-1', limit: 10 },
      })
    );

    await purchaseOrderApi.exportPdf('po-1');
    expect(blobSpy).toHaveBeenCalledWith(PO_PDF_EXPORT_PATH, {
      params: { purchase_order_id: 'po-1' },
    });

    await purchaseOrderApi.exportExcel('po-1');
    expect(blobSpy).toHaveBeenCalledWith(PO_EXCEL_EXPORT_PATH, {
      params: { purchase_order_id: 'po-1' },
    });

    await purchaseOrderApi.bulkCreateLineItems({
      purchase_order_id: 'po-1',
      line_items: [],
    });
    expect(postSpy).toHaveBeenCalledWith(
      `${PO_LINE_ITEMS_BASE_PATH}/bulk-create/`,
      { purchase_order_id: 'po-1', line_items: [] }
    );

    // Payload mappers (employee settlement forces 0 AIT & drops advance_recovery_percent)
    const empPayload = toCreatePoPayload(
      {
        ...baseValidDirectPo,
        settlement_mode: SETTLE_EMPLOYEE,
        settlement_employee_id: 'EMP-1',
        advance_recovery_percent: '25',
        shop_bills: [
          {
            ref: 'sb-1',
            supplier_id: 'shop-1',
            challan_no: 'CH-10',
            invoice_no: '',
            challan_date: futureDate,
          },
        ],
        line_items: [
          {
            ...baseValidDirectPo.line_items[0],
            shop_bill_ref: 'sb-1',
            advance_income_tax_percentage: '5.000',
          },
        ],
      },
      'comp-1'
    );
    expect(empPayload.supplier_id).toBeNull();
    expect(empPayload.settlement_employee_id).toBe('EMP-1');
    expect(empPayload.default_advance_income_tax_percentage).toBe('0.000');
    expect(empPayload.advance_recovery_percent).toBeNull();
    expect(empPayload.line_items[0].shop_bill_ref).toBe('sb-1');
    expect(empPayload.line_items[0].advance_income_tax_percentage).toBe('0.000');

    const editPayload = toEditPoPayload(
      {
        supplier_id: 'sup-2',
        terms_and_conditions_id: '7',
        terms_and_conditions_text: '<p>Revised</p>',
        expected_delivery_date: futureDate,
        purchase_currency_id: '1',
        exchange_currency_id: '1',
        exchange_rate: '1.25',
        default_value_added_tax_percentage: '10',
        default_advance_income_tax_percentage: '2',
        adjustments: [{ name: 'Freight', direction: 'ADD', amount: 50, in_item_cost: true }],
      },
      { settlement_mode: SETTLE_SUPPLIER }
    );
    expect(editPayload.terms_and_conditions_id).toBe(7);
    expect(editPayload.exchange_rate).toBe('1.250');
    expect(editPayload.adjustments[0].amount).toBe('50.000');
  });
});
