import { describe, it, expect, vi, afterEach } from 'vitest';
import { DROPDOWN_REGISTRY, FEATURE_KEYS, erpHttp, isErpPath } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { todayDhaka } from '@/utils/dhakaDate';
import { RFQ_CONFIG } from '../config/module.config';
import { RFQ_DETAIL_CONFIG } from '../config/detail.config';
import {
  CREATE_RFQ_SCHEMA,
  EDIT_RFQ_SCHEMA,
  toCreateRfqPayload,
} from '../config/form.config';
import {
  RFQ_BASE_PATH,
  RFQ_LINE_ITEMS_BASE_PATH,
  RFQ_UTILS_PATH,
  fetchAllRfqSuppliers,
  rfqApi,
} from '../utils/rfqApi';
import {
  buildPlainSupplierItems,
  buildSupplierItems,
} from '../utils/vendorMatch';

const futureDate = (() => {
  const base = new Date(`${todayDhaka()}T00:00:00Z`);
  base.setUTCDate(base.getUTCDate() + 5);
  return base.toISOString().slice(0, 10);
})();

describe('Request For Quotation (RFQ) Module (PR 4A)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(RFQ_CONFIG);

  testCrudApi(rfqApi, {
    basePath: RFQ_BASE_PATH,
    utilsBasePath: RFQ_UTILS_PATH,
    client: erpHttp,
    updateMethod: 'patch',
    methods: ['get', 'getById', 'create', 'update', 'getUtils'],
  });

  testZodSchema(CREATE_RFQ_SCHEMA, {
    validPayload: {
      creation_mode: 'requisition',
      raised_for_po_id: 'rfp-1',
      selected_supplier_ids: ['sup-1'],
      deadline: futureDate,
      delivery_location: 'Dhaka Central Store',
      notes: 'Urgent',
      auto_populate_lines: true,
    },
    invalidCases: [
      {
        description: 'empty creation_mode',
        payload: {
          creation_mode: '',
          selected_supplier_ids: ['sup-1'],
          deadline: futureDate,
          delivery_location: 'Dhaka',
        },
        expectedPath: 'creation_mode',
      },
      {
        description: 'missing suppliers',
        payload: {
          creation_mode: 'requisition',
          raised_for_po_id: 'rfp-1',
          selected_supplier_ids: [],
          deadline: futureDate,
          delivery_location: 'Dhaka',
        },
        expectedPath: 'selected_supplier_ids',
      },
      {
        description: 'po mode missing terms_and_conditions_id',
        payload: {
          creation_mode: 'po',
          po_id: 'po-1',
          selected_supplier_ids: ['sup-1'],
          deadline: futureDate,
          item_required_delivery_date: futureDate,
          delivery_location: 'Dhaka',
        },
        expectedPath: 'terms_and_conditions_id',
      },
    ],
  });

  testZodSchema(EDIT_RFQ_SCHEMA, {
    validPayload: {
      is_po_source: false,
      deadline: futureDate,
      delivery_location: 'Chattogram Warehouse',
      selected_supplier_ids: ['sup-1'],
      notes: '',
    },
    invalidCases: [
      {
        description: 'missing delivery_location',
        payload: {
          is_po_source: false,
          deadline: futureDate,
          delivery_location: '',
          selected_supplier_ids: ['sup-1'],
        },
        expectedPath: 'delivery_location',
      },
    ],
  });

  it('supports capable vendors, publish/cancel, line item endpoints, paginated suppliers, and vendor sorting', async () => {
    expect(isErpPath(RFQ_BASE_PATH)).toBe(true);
    expect(RFQ_CONFIG.featureKey).toBe(FEATURE_KEYS.REQUEST_FOR_QUOTATION);
    expect(RFQ_CONFIG.isHrm).toBe(false);
    expect(RFQ_DETAIL_CONFIG.guideId).toBe('request-for-quotation/detail');
    expect(DROPDOWN_REGISTRY.erp_proc_rfq_status).toBeDefined();
    expect(DROPDOWN_REGISTRY.erp_proc_rfq_supplier).toBeDefined();
    expect(DROPDOWN_REGISTRY.erp_proc_rfq_raised_req).toBeDefined();
    expect(DROPDOWN_REGISTRY.erp_proc_rfq_po).toBeDefined();
    expect(DROPDOWN_REGISTRY.erp_proc_rfq_terms).toBeDefined();

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});
    const patchSpy = vi.spyOn(erpHttp, 'patch').mockResolvedValue({});

    await rfqApi.getCapableVendors({
      companyId: 'c-1',
      raisedForPoId: 'rfp-1',
    });
    expect(getSpy).toHaveBeenCalledWith(
      '/api/procurement/utils/rfq/capable-vendors/',
      expect.objectContaining({
        params: expect.objectContaining({
          company_id: 'c-1',
          raised_for_po_id: 'rfp-1',
        }),
      })
    );

    await rfqApi.publish('rfq-10');
    expect(postSpy).toHaveBeenCalledWith(`${RFQ_BASE_PATH}/rfq-10/publish/`);

    await rfqApi.cancel('rfq-10');
    expect(postSpy).toHaveBeenCalledWith(`${RFQ_BASE_PATH}/rfq-10/cancel/`);

    await rfqApi.updateLineItem('li-5', { quantity: '5.000' });
    expect(patchSpy).toHaveBeenCalledWith(
      `${RFQ_LINE_ITEMS_BASE_PATH}/li-5/update/`,
      { quantity: '5.000' }
    );

    await rfqApi.getLineItemHistory('li-5');
    expect(getSpy).toHaveBeenCalledWith(
      `${RFQ_LINE_ITEMS_BASE_PATH}/li-5/get-rfq-line-item-history/`
    );

    getSpy
      .mockResolvedValueOnce({
        suppliers: { results: [{ id: 's1', supplier_name: 'A' }], next: 'p=2' },
      })
      .mockResolvedValueOnce({
        suppliers: { results: [{ id: 's2', supplier_name: 'B' }], next: null },
      });
    const paged = await fetchAllRfqSuppliers('c-1');
    expect(paged).toHaveLength(2);

    const payload = toCreateRfqPayload({
      creation_mode: 'po',
      po_id: 'po-7',
      selected_supplier_ids: ['s1'],
      deadline: futureDate,
      item_required_delivery_date: futureDate,
      terms_and_conditions_id: 'tc-1',
      delivery_location: 'Site A',
      auto_populate_lines: true,
    });
    expect(payload.mode).toBe('po');
    expect(payload.body.po_id).toBe('po-7');

    const matched = buildSupplierItems([
      {
        id: 's1',
        vendor_name: 'Steel Co',
        match_level: 'full',
        matched_count: 2,
        total_items: 2,
        matched_items: [
          { label: 'Rod', via: 'ITEM' },
          { label: 'Cement', via: 'CATEGORY' },
        ],
      },
      {
        id: 's2',
        vendor_name: 'None Co',
        match_level: 'none',
        matched_count: 0,
        total_items: 2,
      },
    ]);
    expect(matched).toHaveLength(2);
    expect(matched[0].id).toBe('s1');
    expect(matched[0].badgeText).toBe('Covers 2/2');
    expect(matched[1].badgeText).toBe('No match');
    expect(buildPlainSupplierItems([{ id: 's1', supplier_name: 'Steel Co' }])).toHaveLength(1);
  });
});
