import { describe, it, expect, vi, afterEach } from 'vitest';
import { FEATURE_KEYS, PERMISSIONS, erpHttp } from '@/core';
import { FEATURES_REGISTRY } from '@/config/featuresRegistry';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { SALES_CONFIGURATION_CONFIG } from '../config/module.config';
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
});
