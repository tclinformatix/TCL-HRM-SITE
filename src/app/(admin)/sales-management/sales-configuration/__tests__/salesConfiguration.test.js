import { describe, it, expect, vi, afterEach } from 'vitest';
import { FEATURE_KEYS, PERMISSIONS, erpHttp } from '@/core';
import { FEATURES_REGISTRY } from '@/config/featuresRegistry';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { SALES_CONFIGURATION_CONFIG } from '../config/module.config';
import {
  SALES_CONFIGURATION_SCHEMA,
  SALES_CONFIGURATION_FORM_CONFIG,
  toSalesConfigInitialValues,
  toSalesConfigPayload,
} from '../config/form.config';
import { SALES_CONFIG_BASE_PATH, salesConfigApi } from '../utils/salesConfigApi';

describe('Sales Configuration Module (PR 5A)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(SALES_CONFIGURATION_CONFIG);

  it('registers sales-configuration as an ERP module with view/update/audit-view-model permissions', () => {
    const feat = FEATURES_REGISTRY[FEATURE_KEYS.SALES_CONFIGURATION];
    expect(feat.isHrm).toBe(false);
    expect(feat.actions).toEqual(
      expect.arrayContaining([
        PERMISSIONS.VIEW,
        PERMISSIONS.UPDATE,
        PERMISSIONS.AUDIT_VIEW_MODEL,
      ])
    );
    expect(SALES_CONFIGURATION_CONFIG.companyParamKey).toBe('company');
  });

  it('routes fetch, lookups, save, and modelHistory through erpHttp', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});

    await salesConfigApi.fetch(12);
    expect(getSpy).toHaveBeenCalledWith(`${SALES_CONFIG_BASE_PATH}/fetch/`, {
      params: { company: 12 },
    });

    await salesConfigApi.lookups(12);
    expect(getSpy).toHaveBeenCalledWith(`${SALES_CONFIG_BASE_PATH}/lookups/`, {
      params: { company: 12 },
    });

    await salesConfigApi.save({ company: 12, max_discount_percent: '15' });
    expect(postSpy).toHaveBeenCalledWith(`${SALES_CONFIG_BASE_PATH}/save/`, {
      company: 12,
      max_discount_percent: '15',
    });

    await salesConfigApi.modelHistory();
    expect(getSpy).toHaveBeenCalledWith(
      `${SALES_CONFIG_BASE_PATH}/get-model-history/`
    );
  });

  it('validates SALES_CONFIGURATION_SCHEMA and normalizes initial/submit payloads', () => {
    expect(SALES_CONFIGURATION_FORM_CONFIG.sections).toHaveLength(5);
    expect(
      SALES_CONFIGURATION_SCHEMA.safeParse({
        default_revenue_account: '10',
        sales_journal: '20',
      }).success
    ).toBe(true);
    expect(
      SALES_CONFIGURATION_SCHEMA.safeParse({
        default_revenue_account: '',
        sales_journal: '',
      }).success
    ).toBe(false);
    expect(
      SALES_CONFIGURATION_SCHEMA.safeParse({
        default_revenue_account: '10',
        sales_journal: '20',
        max_discount_percent: '150',
      }).success
    ).toBe(false);

    const init = toSalesConfigInitialValues({
      default_revenue_account: 10,
      sales_journal: 20,
      quotation_validity_days: 45,
      vat_registration_no: 'BIN-1',
    });
    expect(init.default_revenue_account).toBe('10');
    expect(init.quotation_validity_days).toBe('45');

    const payload = toSalesConfigPayload({
      default_revenue_account: '10',
      ar_account: '',
      vat_registration_no: '',
    });
    expect(payload.default_revenue_account).toBe('10');
    expect(payload.ar_account).toBeNull();
    expect(payload.vat_registration_no).toBe('');
  });
});
