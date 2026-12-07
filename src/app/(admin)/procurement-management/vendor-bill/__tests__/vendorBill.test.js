import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  DROPDOWN_REGISTRY,
  FEATURE_KEYS,
  PERMISSIONS,
  erpHttp,
  isErpPath,
} from '@/core';
import { FEATURES_REGISTRY } from '@/config/featuresRegistry';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { VENDOR_BILL_CONFIG } from '../config/module.config';
import {
  VENDOR_BILL_DETAIL_CONFIG,
  buildVendorBillSections,
  buildVendorBillStats,
} from '../config/detail.config';
import {
  CREATE_VENDOR_BILL_SCHEMA,
  EDIT_VENDOR_BILL_SCHEMA,
  buildCreateVendorBillPayload,
  buildEditVendorBillDiffPayload,
  sameNumericOrText,
} from '../config/form.config';
import {
  VENDOR_BILL_BASE_PATH,
  VENDOR_BILL_LOOKUPS_PATH,
  vendorBillApi,
} from '../utils/vendorBillApi';

const validCreateHeader = {
  supplier: 'sup-10',
  purchase_order: 'po-99',
  bill_type: 'GOODS',
  supplier_invoice_no: 'INV-2026-001',
  supplier_invoice_date: '2026-12-07',
  supplier_invoice_received_date: '',
  exchange_rate: '1.000',
  other_charges: '0.000',
  remarks: 'Received complete shipment',
};

describe('Vendor Bill Module (PR 4C)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(VENDOR_BILL_CONFIG);

  testCrudApi(vendorBillApi, {
    basePath: VENDOR_BILL_BASE_PATH,
    utilsBasePath: `${VENDOR_BILL_LOOKUPS_PATH}/companies/`,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'getUtils'],
  });

  testZodSchema(CREATE_VENDOR_BILL_SCHEMA, {
    validPayload: validCreateHeader,
    invalidCases: [
      {
        description: 'missing supplier',
        payload: { ...validCreateHeader, supplier: '' },
        expectedPath: 'supplier',
      },
      {
        description: 'missing purchase order',
        payload: { ...validCreateHeader, purchase_order: '' },
        expectedPath: 'purchase_order',
      },
      {
        description: 'missing supplier invoice number',
        payload: { ...validCreateHeader, supplier_invoice_no: '  ' },
        expectedPath: 'supplier_invoice_no',
      },
      {
        description: 'missing supplier invoice date',
        payload: { ...validCreateHeader, supplier_invoice_date: '' },
        expectedPath: 'supplier_invoice_date',
      },
      {
        description: 'negative unplanned charges',
        payload: { ...validCreateHeader, other_charges: '-10' },
        expectedPath: 'other_charges',
      },
    ],
  });

  testZodSchema(EDIT_VENDOR_BILL_SCHEMA, {
    validPayload: {
      supplier_invoice_no: 'INV-2026-002',
      supplier_invoice_date: '2026-12-07',
      supplier_invoice_received_date: '',
      exchange_rate: '1.000',
      other_charges: '25.000',
      remarks: '',
    },
    invalidCases: [
      {
        description: 'blank invoice number',
        payload: {
          supplier_invoice_no: '',
          supplier_invoice_date: '2026-12-07',
        },
        expectedPath: 'supplier_invoice_no',
      },
      {
        description: 'blank invoice date',
        payload: {
          supplier_invoice_no: 'INV-2',
          supplier_invoice_date: '',
        },
        expectedPath: 'supplier_invoice_date',
      },
    ],
  });

  it('registers ERP feature metadata (isHrm: false, hold action) and System B dropdowns', () => {
    const feat = FEATURES_REGISTRY[FEATURE_KEYS.VENDOR_BILL];
    expect(feat).toBeDefined();
    expect(feat.isHrm).toBe(false);
    expect(feat.actions).toContain(PERMISSIONS.HOLD);
    expect(feat.actions).toContain(PERMISSIONS.REVERSE);
    expect(isErpPath(VENDOR_BILL_BASE_PATH)).toBe(true);
    expect(VENDOR_BILL_CONFIG.idParam).toBe('billId');
    expect(VENDOR_BILL_CONFIG.companyParamKey).toBe('company_id');

    expect(DROPDOWN_REGISTRY.erp_proc_vb_status.isStatic).toBe(true);
    expect(DROPDOWN_REGISTRY.erp_proc_vb_match_status.isStatic).toBe(true);
    expect(DROPDOWN_REGISTRY.erp_proc_vb_supplier.protocol).toBe('lookup');
    expect(DROPDOWN_REGISTRY.erp_proc_vb_supplier.requiresCompany).toBe(true);
  });

  it('maps System B lookups, 3-way match, GRN picker, lifecycle actions & backward-compat .bills alias onto erpHttp', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({ results: [] });
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ ok: true });
    const putSpy = vi.spyOn(erpHttp, 'put').mockResolvedValue({ ok: true });

    await vendorBillApi.getUtils();
    expect(getSpy).toHaveBeenCalledWith(
      `${VENDOR_BILL_LOOKUPS_PATH}/companies/`,
      { params: {} }
    );

    await vendorBillApi.lookups.suppliers({ company_id: 'comp-7', search: 'apex' });
    expect(getSpy).toHaveBeenCalledWith(
      `${VENDOR_BILL_LOOKUPS_PATH}/suppliers/`,
      expect.objectContaining({
        params: { company_id: 'comp-7', search: 'apex' },
      })
    );

    await vendorBillApi.billableGrns({ supplier: 'sup-1', purchaseOrder: 'po-2' });
    expect(getSpy).toHaveBeenCalledWith(
      `${VENDOR_BILL_BASE_PATH}/billable-grns/`,
      expect.objectContaining({
        params: { supplier: 'sup-1', purchase_order: 'po-2' },
      })
    );

    await vendorBillApi.getMatch(55);
    expect(getSpy).toHaveBeenCalledWith(`${VENDOR_BILL_BASE_PATH}/55/match/`);

    await vendorBillApi.submitApproval(55);
    expect(postSpy).toHaveBeenCalledWith(
      `${VENDOR_BILL_BASE_PATH}/55/submit-approval/`,
      {}
    );

    await vendorBillApi.paymentHold(55, { hold: true, reason: 'Disputed qty' });
    expect(postSpy).toHaveBeenCalledWith(
      `${VENDOR_BILL_BASE_PATH}/55/payment-hold/`,
      { hold: true, reason: 'Disputed qty' }
    );

    await vendorBillApi.bills.update(55, { remarks: 'Updated' });
    expect(putSpy).toHaveBeenCalledWith(`${VENDOR_BILL_BASE_PATH}/55/update/`, {
      remarks: 'Updated',
    });

    await vendorBillApi.bills.reverse(55, {
      reversal_date: '2026-12-07',
      reason: 'Wrong invoice',
    });
    expect(postSpy).toHaveBeenCalledWith(
      `${VENDOR_BILL_BASE_PATH}/55/reverse/`,
      { reversal_date: '2026-12-07', reason: 'Wrong invoice' }
    );
  });

  it('builds create payload and dirty-diff update payload preserving untouched adjustments and explicit resets', () => {
    const createPayload = buildCreateVendorBillPayload(
      validCreateHeader,
      [{ grn_line: 'gl-1' }, { grn_line: 'gl-2' }],
      {
        'gl-1': {
          billed_quantity: '5',
          invoice_unit_price: '120',
          vat_percentage: '15',
          ait_percentage: '',
          discount_amount: '',
        },
        'gl-2': {
          billed_quantity: '2',
          invoice_unit_price: '50',
          vat_percentage: '',
          ait_percentage: '5',
          discount_amount: '10',
        },
      },
      { 'adj-1': '300', 'adj-2': '' }
    );

    expect(createPayload.line_items).toEqual([
      {
        grn_line: 'gl-1',
        billed_quantity: 5,
        invoice_unit_price: 120,
        vat_percentage: 15,
      },
      {
        grn_line: 'gl-2',
        billed_quantity: 2,
        invoice_unit_price: 50,
        ait_percentage: 5,
        discount_amount: 10,
      },
    ]);
    expect(createPayload.adjustments).toEqual([
      { po_adjustment: 'adj-1', amount: 300 },
    ]);

    expect(sameNumericOrText('12.500', 12.5)).toBe(true);
    expect(sameNumericOrText('', 0)).toBe(false);

    const existingBill = {
      supplier_invoice_no: 'INV-1',
      supplier_invoice_date: '2026-12-01',
      supplier_invoice_received_date: '',
      exchange_rate: '1.000',
      other_charges: '0.000',
      remarks: 'Initial',
      line_items: [
        {
          id: 'l-1',
          billed_quantity: '10.000',
          invoice_unit_price: '100.00',
          discount_amount: '0.000',
          vat_percentage: '15.00',
          ait_percentage: '5.00',
        },
      ],
      adjustments: [
        {
          id: 'a-1',
          po_adjustment: 'poa-1',
          amount: '500.000',
          amount_overridden: true,
        },
        {
          id: 'a-2',
          po_adjustment: 'poa-2',
          amount: '200.000',
          amount_overridden: false,
        },
      ],
    };

    // Unchanged values -> empty payload
    expect(
      buildEditVendorBillDiffPayload(
        {
          supplier_invoice_no: 'INV-1',
          supplier_invoice_date: '2026-12-01',
          supplier_invoice_received_date: '',
          exchange_rate: '1',
          other_charges: '0',
          remarks: 'Initial',
        },
        existingBill,
        {
          'l-1': {
            billed_quantity: '10',
            invoice_unit_price: '100',
            discount_amount: '0',
            vat_percentage: '15',
            ait_percentage: '5',
          },
        },
        { 'a-1': '500', 'a-2': '200.000' }
      )
    ).toEqual({});

    // Modified invoice price + cleared overridden adjustment -> exact diff & reset
    const diff = buildEditVendorBillDiffPayload(
      {
        supplier_invoice_no: 'INV-1B',
        supplier_invoice_date: '2026-12-01',
        supplier_invoice_received_date: '',
        exchange_rate: '1',
        other_charges: '0',
        remarks: 'Initial',
      },
      existingBill,
      {
        'l-1': {
          billed_quantity: '10.000',
          invoice_unit_price: '105',
          discount_amount: '0.000',
          vat_percentage: '15.00',
          ait_percentage: '5.00',
        },
      },
      { 'a-1': '', 'a-2': '200' }
    );

    expect(diff).toEqual({
      supplier_invoice_no: 'INV-1B',
      line_items: [{ id: 'l-1', invoice_unit_price: 105 }],
      adjustments: [{ id: 'a-1', po_adjustment: 'poa-1', reset: true }],
    });
  });

  it('builds KPI stats and overview/amounts sections cleanly', () => {
    expect(VENDOR_BILL_DETAIL_CONFIG.idParam).toBe('billId');
    const sample = {
      id: 'vb-1',
      bill_no: 'VB-0001',
      total_payable: '5000.000',
      open_amount: '2500.000',
      match_status: 'VARIANCE',
      price_variance_amount: '100.000',
      payment_status: 'PARTIAL',
      settled_amount: '2000.000',
      advance_adjusted_amount: '500.000',
    };
    const stats = buildVendorBillStats(sample);
    const sections = buildVendorBillSections(sample);
    expect(stats).toHaveLength(4);
    expect(sections).toHaveLength(2);
    expect(sections[0].guideAnchor).toBe('vendor-bill/detail.overview');
    expect(sections[1].guideAnchor).toBe('vendor-bill/detail.amounts');
  });
});
