import { describe, it, expect, vi, afterEach } from 'vitest';
import { DROPDOWN_REGISTRY, FEATURE_KEYS, erpHttp, isErpPath } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { PROCUREMENT_ACCOUNTING_CONFIG } from '../config/module.config';
import {
  PROCUREMENT_ACCOUNTING_CONFIG_SCHEMA,
  PROCUREMENT_ACCOUNTING_FORM_CONFIG,
  PROCUREMENT_CONFIG_FORM_TEST_CASES,
  toProcurementConfigForm,
  toProcurementConfigPayload,
} from '../config/form.config';
import {
  ACCOUNTING_CONFIG_SENTINEL_ID,
  PROCUREMENT_ACCOUNTING_CONFIG_BASE_PATH,
  hasMissingAccountingConfigSentinel,
  procurementAccountingConfigApi,
  stripAccountingConfigSentinel,
} from '../utils/procurementAccountingConfigApi';

describe('Procurement Accounting Config Module (PR 4A)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(PROCUREMENT_ACCOUNTING_CONFIG);

  testZodSchema(PROCUREMENT_ACCOUNTING_CONFIG_SCHEMA, {
    validPayload: PROCUREMENT_CONFIG_FORM_TEST_CASES.validPayload,
    invalidCases: [
      {
        description: 'sentinel -1 account id rejected',
        payload: PROCUREMENT_CONFIG_FORM_TEST_CASES.invalidCases[0].data,
        expectedPath: 'default_ap_account',
      },
      {
        description: 'price tolerance percentage above 100 rejected',
        payload: PROCUREMENT_CONFIG_FORM_TEST_CASES.invalidCases[1].data,
        expectedPath: 'price_tolerance_percentage',
      },
    ],
  });

  it('handles MetadataBuilder utils, -1 sentinel stripping, singleton get/set-config, and rounding', async () => {
    expect(isErpPath(PROCUREMENT_ACCOUNTING_CONFIG_BASE_PATH)).toBe(true);
    expect(PROCUREMENT_ACCOUNTING_CONFIG.featureKey).toBe(
      FEATURE_KEYS.PROCUREMENT_ACCOUNTING_CONFIG
    );
    expect(PROCUREMENT_ACCOUNTING_CONFIG.isHrm).toBe(false);
    expect(DROPDOWN_REGISTRY.erp_proc_acc_account).toBeDefined();
    expect(DROPDOWN_REGISTRY.erp_proc_acc_journal).toBeDefined();

    const sentinelPayload = {
      accounts: [{ id: ACCOUNTING_CONFIG_SENTINEL_ID, name: 'No Accounting Config' }],
    };
    expect(hasMissingAccountingConfigSentinel(sentinelPayload)).toBe(true);
    const stripped = stripAccountingConfigSentinel([
      { id: '-1', name: 'Sentinel' },
      { id: 'acc-1', name: 'Real Account' },
    ]);
    expect(stripped.noAccountingConfig).toBe(true);
    expect(stripped.accounts).toEqual([{ id: 'acc-1', name: 'Real Account' }]);

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});

    await procurementAccountingConfigApi.getCompanies();
    expect(getSpy).toHaveBeenCalledWith(
      `${PROCUREMENT_ACCOUNTING_CONFIG_BASE_PATH}/utils/`,
      expect.objectContaining({ params: { static: 'true' } })
    );

    await procurementAccountingConfigApi.getConfig('comp-1');
    expect(getSpy).toHaveBeenCalledWith(
      `${PROCUREMENT_ACCOUNTING_CONFIG_BASE_PATH}/get-config/`,
      expect.objectContaining({ params: { company_id: 'comp-1' } })
    );

    const apiPayload = toProcurementConfigPayload(
      {
        ...PROCUREMENT_CONFIG_FORM_TEST_CASES.validPayload,
        price_tolerance_percentage: '2.3451',
      },
      'comp-1'
    );
    expect(apiPayload.purchase_returns_account).toBeNull();
    expect(apiPayload.price_tolerance_percentage).toBe('2.346');

    await procurementAccountingConfigApi.setConfig(apiPayload);
    expect(postSpy).toHaveBeenCalledWith(
      `${PROCUREMENT_ACCOUNTING_CONFIG_BASE_PATH}/set-config/`,
      apiPayload
    );

    await procurementAccountingConfigApi.getModelHistory();
    expect(getSpy).toHaveBeenCalledWith(
      `${PROCUREMENT_ACCOUNTING_CONFIG_BASE_PATH}/get-procurement-accounting-config-model-history/`
    );

    const formState = toProcurementConfigForm({
      default_ap_account: 'acc-1',
      price_tolerance_percentage: 5,
    });
    expect(formState.price_tolerance_percentage).toBe('5.000');
    expect(PROCUREMENT_ACCOUNTING_FORM_CONFIG.sections).toHaveLength(4);
  });
});
