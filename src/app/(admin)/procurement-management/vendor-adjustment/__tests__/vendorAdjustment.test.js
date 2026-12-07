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
import { VENDOR_ADJUSTMENT_CONFIG } from '../config/module.config';
import {
  VENDOR_ADJUSTMENT_DETAIL_CONFIG,
  buildVendorAdjustmentSections,
  buildVendorAdjustmentStats,
  computeAdjustmentTotals,
} from '../config/detail.config';
import {
  ADJUSTMENT_REASON_SCHEMA,
  VENDOR_ADJUSTMENT_SCHEMA,
  toVendorAdjustmentPayload,
  validateAdjustmentCreditLimits,
} from '../config/form.config';
import {
  ADJUSTMENT_STATUSES,
  VENDOR_ADJUSTMENT_BASE_PATH,
  VENDOR_ADJUSTMENT_LOOKUPS_PATH,
  vendorAdjustmentApi,
} from '../utils/vendorAdjustmentApi';

const validAdjustmentPayload = {
  supplier: 'sup-22',
  adjustment_date: '2026-12-07',
  narration: 'Recover PO advance against posted bill',
  lines: [
    {
      advance: 'adv-1',
      vendor_bill: 'vb-10',
      amount: '1500.000',
    },
  ],
};

describe('Vendor Adjustment Module (PR 4C)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(VENDOR_ADJUSTMENT_CONFIG);

  testCrudApi(vendorAdjustmentApi, {
    basePath: VENDOR_ADJUSTMENT_BASE_PATH,
    utilsBasePath: `${VENDOR_ADJUSTMENT_LOOKUPS_PATH}/companies/`,
    client: erpHttp,
    updateMethod: 'post',
    methods: ['get', 'getById', 'create', 'update', 'getUtils'],
  });

  testZodSchema(VENDOR_ADJUSTMENT_SCHEMA, {
    validPayload: validAdjustmentPayload,
    invalidCases: [
      {
        description: 'missing supplier',
        payload: { ...validAdjustmentPayload, supplier: '' },
        expectedPath: 'supplier',
      },
      {
        description: 'missing adjustment date',
        payload: { ...validAdjustmentPayload, adjustment_date: '' },
        expectedPath: 'adjustment_date',
      },
      {
        description: 'empty valid lines',
        payload: {
          ...validAdjustmentPayload,
          lines: [{ advance: 'adv-1', vendor_bill: '', amount: '0' }],
        },
        expectedPath: 'lines',
      },
    ],
  });

  testZodSchema(ADJUSTMENT_REASON_SCHEMA, {
    validPayload: {
      reason: 'Superseded by revised bill',
      reversal_date: '2026-12-07',
    },
    invalidCases: [
      {
        description: 'empty reason',
        payload: { reason: '   ', reversal_date: '2026-12-07' },
        expectedPath: 'reason',
      },
    ],
  });

  it('registers ERP feature metadata (isHrm: false, post/approve/reverse) and System B dropdowns', () => {
    const feat = FEATURES_REGISTRY[FEATURE_KEYS.VENDOR_ADJUSTMENT];
    expect(feat).toBeDefined();
    expect(feat.isHrm).toBe(false);
    expect(feat.actions).toContain(PERMISSIONS.POST);
    expect(feat.actions).toContain(PERMISSIONS.APPROVE);
    expect(feat.actions).toContain(PERMISSIONS.REVERSE);
    expect(isErpPath(VENDOR_ADJUSTMENT_BASE_PATH)).toBe(true);
    expect(VENDOR_ADJUSTMENT_CONFIG.idParam).toBe('adjustmentId');
    expect(VENDOR_ADJUSTMENT_CONFIG.companyParamKey).toBe('company');
    expect(ADJUSTMENT_STATUSES).toHaveLength(7);

    expect(DROPDOWN_REGISTRY.erp_proc_va_status.isStatic).toBe(true);
    expect(DROPDOWN_REGISTRY.erp_proc_va_supplier.protocol).toBe('lookup');
    expect(DROPDOWN_REGISTRY.erp_proc_va_supplier.requiresCompany).toBe(true);
  });

  it('validates aggregate credit availability across lines and formats clean payloads', () => {
    const credits = [
      { id: 'adv-1', advance_no: 'ADV-001', available: '1000.000' },
      { id: 'adv-2', advance_no: 'ADV-002', available: '500.000' },
    ];

    expect(
      validateAdjustmentCreditLimits(
        [
          { advance: 'adv-1', vendor_bill: 'vb-1', amount: '600' },
          { advance: 'adv-1', vendor_bill: 'vb-2', amount: '400' },
        ],
        credits
      )
    ).toBeNull();

    const overErr = validateAdjustmentCreditLimits(
      [
        { advance: 'adv-1', vendor_bill: 'vb-1', amount: '700' },
        { advance: 'adv-1', vendor_bill: 'vb-2', amount: '400' },
      ],
      credits
    );
    expect(overErr).toContain('ADV-001');

    const payload = toVendorAdjustmentPayload({
      ...validAdjustmentPayload,
      lines: [
        ...validAdjustmentPayload.lines,
        { advance: 'adv-2', vendor_bill: '', amount: '100' },
      ],
    });
    expect(payload.lines).toEqual([
      { advance: 'adv-1', vendor_bill: 'vb-10', amount: '1500.000' },
    ]);
  });

  it('maps System B lookups, POST update, suggest, maker-checker & GL posting endpoints onto erpHttp', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({ results: [] });
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ ok: true });

    await vendorAdjustmentApi.getUtils();
    expect(getSpy).toHaveBeenCalledWith(
      `${VENDOR_ADJUSTMENT_LOOKUPS_PATH}/companies/`,
      { params: {} }
    );

    await vendorAdjustmentApi.lookups.suppliers('comp-2', 'steel');
    expect(getSpy).toHaveBeenCalledWith(
      `${VENDOR_ADJUSTMENT_LOOKUPS_PATH}/suppliers/`,
      expect.objectContaining({
        params: { company_id: 'comp-2', search: 'steel' },
      })
    );

    await vendorAdjustmentApi.lookups.openBills('sup-22', 'adj-9');
    expect(getSpy).toHaveBeenCalledWith(
      `${VENDOR_ADJUSTMENT_LOOKUPS_PATH}/open-bills/`,
      expect.objectContaining({
        params: { supplier: 'sup-22', exclude_adjustment: 'adj-9' },
      })
    );

    await vendorAdjustmentApi.suggest('vb-10');
    expect(getSpy).toHaveBeenCalledWith(
      `${VENDOR_ADJUSTMENT_BASE_PATH}/suggest/`,
      expect.objectContaining({ params: { bill: 'vb-10' } })
    );

    await vendorAdjustmentApi.update(42, validAdjustmentPayload);
    expect(postSpy).toHaveBeenCalledWith(
      `${VENDOR_ADJUSTMENT_BASE_PATH}/42/update/`,
      validAdjustmentPayload
    );

    await vendorAdjustmentApi.submit(42);
    expect(postSpy).toHaveBeenCalledWith(
      `${VENDOR_ADJUSTMENT_BASE_PATH}/42/submit/`,
      {}
    );

    await vendorAdjustmentApi.approve(42);
    expect(postSpy).toHaveBeenCalledWith(
      `${VENDOR_ADJUSTMENT_BASE_PATH}/42/approve/`,
      {}
    );

    await vendorAdjustmentApi.reject(42, 'Mismatch');
    expect(postSpy).toHaveBeenCalledWith(
      `${VENDOR_ADJUSTMENT_BASE_PATH}/42/reject/`,
      { rejection_reason: 'Mismatch' }
    );

    await vendorAdjustmentApi.cancel(42, 'No longer needed');
    expect(postSpy).toHaveBeenCalledWith(
      `${VENDOR_ADJUSTMENT_BASE_PATH}/42/cancel/`,
      { reason: 'No longer needed' }
    );

    await vendorAdjustmentApi.post(42);
    expect(postSpy).toHaveBeenCalledWith(
      `${VENDOR_ADJUSTMENT_BASE_PATH}/42/post/`,
      {}
    );

    await vendorAdjustmentApi.reverse(42, {
      reversal_date: '2026-12-07',
      reason: 'Correction',
    });
    expect(postSpy).toHaveBeenCalledWith(
      `${VENDOR_ADJUSTMENT_BASE_PATH}/42/reverse/`,
      { reversal_date: '2026-12-07', reason: 'Correction' }
    );
  });

  it('computes line totals and builds KPI stats and overview sections', () => {
    expect(VENDOR_ADJUSTMENT_DETAIL_CONFIG.idParam).toBe('adjustmentId');
    const sample = {
      id: 'adj-1',
      adjustment_no: 'ADJ-0001',
      supplier_name: 'Apex Traders',
      adjustment_date: '2026-12-07',
      status: 'POSTED',
      is_system_suggested: true,
      lines: [
        { id: '1', amount: '1000', ait_released: '50', ap_settled: '1050' },
        { id: '2', amount: '500', ait_released: '0', ap_settled: '500' },
      ],
    };
    expect(computeAdjustmentTotals(sample)).toEqual({
      amount: 1500,
      ait: 50,
      ap: 1550,
    });
    expect(buildVendorAdjustmentStats(sample)).toHaveLength(4);
    const sections = buildVendorAdjustmentSections(sample);
    expect(sections).toHaveLength(1);
    expect(sections[0].guideAnchor).toBe('vendor-adjustment/detail.overview');
  });
});
