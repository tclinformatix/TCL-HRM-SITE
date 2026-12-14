import { describe, it, expect, vi, afterEach } from 'vitest';
import { FEATURE_KEYS, PERMISSIONS, erpHttp } from '@/core';
import { FEATURES_REGISTRY } from '@/config/featuresRegistry';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import {
  PRODUCTION_CONFIG_BASE_PATH,
  productionConfigApi,
} from '@/components/production/productionApi';
import { PRODUCTION_CONFIGURATION_CONFIG } from '../config/module.config';
import {
  PRODUCTION_CONFIGURATION_SCHEMA,
  PRODUCTION_CONFIGURATION_FORM_CONFIG,
  toProductionConfigInitialValues,
  toProductionConfigPayload,
} from '../config/form.config';

describe('Production Configuration Module (Arch F)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(PRODUCTION_CONFIGURATION_CONFIG);

  it('registers production-configuration as an ERP module with view/update/audit-view-model permissions', () => {
    const feat = FEATURES_REGISTRY[FEATURE_KEYS.PRODUCTION_CONFIGURATION];
    expect(feat.isHrm).toBe(false);
    expect(feat.actions).toEqual(
      expect.arrayContaining([
        PERMISSIONS.VIEW,
        PERMISSIONS.UPDATE,
        PERMISSIONS.AUDIT_VIEW_MODEL,
      ])
    );
    expect(PRODUCTION_CONFIGURATION_CONFIG.companyParamKey).toBe('company');
  });

  it('routes fetch, lookups, save, and modelHistory through erpHttp', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});

    await productionConfigApi.fetch('comp-1');
    expect(getSpy).toHaveBeenCalledWith(`${PRODUCTION_CONFIG_BASE_PATH}/fetch/`, {
      params: { company: 'comp-1' },
    });

    await productionConfigApi.lookups('comp-1');
    expect(getSpy).toHaveBeenCalledWith(`${PRODUCTION_CONFIG_BASE_PATH}/lookups/`, {
      params: { company: 'comp-1' },
    });

    await productionConfigApi.save({ company: 'comp-1', wip_account: '10' });
    expect(postSpy).toHaveBeenCalledWith(`${PRODUCTION_CONFIG_BASE_PATH}/save/`, {
      company: 'comp-1',
      wip_account: '10',
    });

    await productionConfigApi.modelHistory();
    expect(getSpy).toHaveBeenCalledWith(
      `${PRODUCTION_CONFIG_BASE_PATH}/get-model-history/`
    );
  });

  it('validates PRODUCTION_CONFIGURATION_SCHEMA and normalizes spend account arrays', () => {
    expect(PRODUCTION_CONFIGURATION_FORM_CONFIG.sections).toHaveLength(4);
    expect(
      PRODUCTION_CONFIGURATION_SCHEMA.safeParse({
        wip_account: '1',
        production_variance_account: '2',
        production_journal: '3',
        labour_spend_accounts: ['10', '11'],
      }).success
    ).toBe(true);
    expect(
      PRODUCTION_CONFIGURATION_SCHEMA.safeParse({
        wip_account: '',
        production_variance_account: '',
        production_journal: '',
      }).success
    ).toBe(false);

    const init = toProductionConfigInitialValues({
      wip_account: 1,
      labour_spend_accounts: [10, 11],
      allow_over_production_percent: 15,
    });
    expect(init.wip_account).toBe('1');
    expect(init.labour_spend_accounts).toEqual(['10', '11']);
    expect(init.allow_over_production_percent).toBe('15');

    const payload = toProductionConfigPayload({
      wip_account: '1',
      absorbed_labour_account: '',
      labour_spend_accounts: ['10'],
    });
    expect(payload.wip_account).toBe('1');
    expect(payload.absorbed_labour_account).toBeNull();
    expect(payload.labour_spend_accounts).toEqual(['10']);
  });
});
