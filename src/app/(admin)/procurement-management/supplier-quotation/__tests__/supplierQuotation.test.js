import { describe, it, expect, vi, afterEach } from 'vitest';
import { DROPDOWN_REGISTRY, FEATURE_KEYS, erpHttp, isErpPath } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { SUPPLIER_QUOTATION_CONFIG } from '../config/module.config';
import { SUPPLIER_QUOTATION_DETAIL_CONFIG } from '../config/detail.config';
import {
  SQ_LINE_ITEM_FORM_TEST_CASES,
  SQ_LINE_ITEM_SCHEMA,
  SUPPLIER_QUOTATION_HEADER_SCHEMA,
  computeSqLinePreviewTotal,
  toSqHeaderPayload,
  toSqLineItemPayload,
} from '../config/form.config';
import {
  SUPPLIER_QUOTATION_BASE_PATH,
  SUPPLIER_QUOTATION_LINE_ITEMS_PATH,
  SUPPLIER_QUOTATION_LINE_ITEM_UTILS_PATH,
  SUPPLIER_QUOTATION_UTILS_PATH,
  normalizeSqDetail,
  supplierQuotationApi,
} from '../utils/supplierQuotationApi';

describe('Supplier Quotation Module (PR 4A)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(SUPPLIER_QUOTATION_CONFIG);

  testCrudApi(supplierQuotationApi, {
    basePath: SUPPLIER_QUOTATION_BASE_PATH,
    utilsBasePath: SUPPLIER_QUOTATION_UTILS_PATH,
    client: erpHttp,
    updateMethod: 'patch',
    methods: ['get', 'getById', 'update', 'getUtils'],
  });

  testZodSchema(SUPPLIER_QUOTATION_HEADER_SCHEMA, {
    validPayload: { vat_percentage: '15.000', ait_percentage: '5.000', discount: '0.000' },
    invalidCases: [
      {
        description: 'vat_percentage above 100',
        payload: { vat_percentage: '120', ait_percentage: '5', discount: '0' },
        expectedPath: 'vat_percentage',
      },
    ],
  });

  testZodSchema(SQ_LINE_ITEM_SCHEMA, {
    validPayload: SQ_LINE_ITEM_FORM_TEST_CASES.validPayload,
    invalidCases: [
      {
        description: 'missing rfq_line_item_id',
        payload: SQ_LINE_ITEM_FORM_TEST_CASES.invalidCases[0].data,
        expectedPath: 'rfq_line_item_id',
      },
      {
        description: 'missing unit_price',
        payload: SQ_LINE_ITEM_FORM_TEST_CASES.invalidCases[1].data,
        expectedPath: 'unit_price',
      },
    ],
  });

  it('normalizes quotation_status + can_cancel, sets rfq_lines=true, and routes submit/cancel/line-item CRUD', async () => {
    expect(isErpPath(SUPPLIER_QUOTATION_BASE_PATH)).toBe(true);
    expect(SUPPLIER_QUOTATION_CONFIG.featureKey).toBe(
      FEATURE_KEYS.SUPPLIER_QUOTATION
    );
    expect(SUPPLIER_QUOTATION_CONFIG.isHrm).toBe(false);
    expect(SUPPLIER_QUOTATION_DETAIL_CONFIG.guideId).toBe(
      'supplier-quotation/detail'
    );
    expect(DROPDOWN_REGISTRY.erp_proc_sq_status).toBeDefined();
    expect(DROPDOWN_REGISTRY.erp_proc_sq_rfq).toBeDefined();
    expect(DROPDOWN_REGISTRY.erp_proc_sq_supplier).toBeDefined();
    expect(DROPDOWN_REGISTRY.erp_proc_sq_terms).toBeDefined();
    expect(DROPDOWN_REGISTRY.erp_proc_sq_currency).toBeDefined();

    // Backend serializer get_can_cancel inverted bug defense
    const normalizedPending = normalizeSqDetail({
      data: {
        id: 'sq-1',
        quotation_status: 'PENDING',
        can_cancel: false,
        can_submit: true,
      },
    });
    expect(normalizedPending.status).toBe('PENDING');
    expect(normalizedPending.can_cancel).toBe(true);

    const normalizedCancelled = normalizeSqDetail({
      data: { id: 'sq-2', quotation_status: 'CANCELLED', can_cancel: true },
    });
    expect(normalizedCancelled.can_cancel).toBe(false);

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});
    const patchSpy = vi.spyOn(erpHttp, 'patch').mockResolvedValue({});
    const deleteSpy = vi.spyOn(erpHttp, 'delete').mockResolvedValue(null);

    await supplierQuotationApi.getLineItemUtils({
      companyId: 'c1',
      rfqId: 'r1',
      supplierQuotationId: 'sq1',
    });
    expect(getSpy).toHaveBeenCalledWith(
      SUPPLIER_QUOTATION_LINE_ITEM_UTILS_PATH,
      expect.objectContaining({
        params: expect.objectContaining({
          company_id: 'c1',
          rfq_id: 'r1',
          supplier_quotation_id: 'sq1',
          rfq_lines: 'true',
        }),
      })
    );

    await supplierQuotationApi.submit('sq1');
    expect(postSpy).toHaveBeenCalledWith(
      `${SUPPLIER_QUOTATION_BASE_PATH}/sq1/submit/`
    );

    await supplierQuotationApi.cancel('sq1');
    expect(postSpy).toHaveBeenCalledWith(
      `${SUPPLIER_QUOTATION_BASE_PATH}/sq1/cancel/`
    );

    await supplierQuotationApi.createLineItem({
      supplier_quotation_id: 'sq1',
      unit_price: '100.000',
    });
    expect(postSpy).toHaveBeenCalledWith(
      `${SUPPLIER_QUOTATION_LINE_ITEMS_PATH}/create/`,
      { supplier_quotation_id: 'sq1', unit_price: '100.000' }
    );

    await supplierQuotationApi.updateLineItem('li1', { unit_price: '120.000' });
    expect(patchSpy).toHaveBeenCalledWith(
      `${SUPPLIER_QUOTATION_LINE_ITEMS_PATH}/li1/update/`,
      { unit_price: '120.000' }
    );

    await supplierQuotationApi.deleteLineItem('li1');
    expect(deleteSpy).toHaveBeenCalledWith(
      `${SUPPLIER_QUOTATION_LINE_ITEMS_PATH}/li1/delete/`
    );

    expect(
      toSqHeaderPayload({ vat_percentage: 15, ait_percentage: 5, discount: 10 })
    ).toEqual({
      vat_percentage: '15.000',
      ait_percentage: '5.000',
      discount: '10.000',
    });

    expect(
      toSqLineItemPayload({
        rfq_line_item_id: '25',
        unit_price: '100',
        value_added_tax_percentage: '15',
        advance_income_tax_percentage: '5',
        discount_amount: '10',
        notes: 'Valid',
      })
    ).toEqual({
      rfq_line_item_id: 25,
      unit_price: '100.000',
      value_added_tax_percentage: '15.000',
      advance_income_tax_percentage: '5.000',
      discount_amount: '10.000',
      notes: 'Valid',
    });

    // subtotal=200, vat=30, ait=(230*5%)=11.5, discount=10 -> 208.5
    expect(
      computeSqLinePreviewTotal({
        quantity: 2,
        unitPrice: 100,
        vatPercentage: 15,
        aitPercentage: 5,
        discountAmount: 10,
      })
    ).toBeCloseTo(208.5, 4);
  });
});
