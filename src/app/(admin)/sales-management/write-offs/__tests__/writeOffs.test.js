import { describe, it, expect, vi, afterEach } from 'vitest';
import { FEATURE_KEYS, PERMISSIONS, DROPDOWN_REGISTRY, erpHttp } from '@/core';
import { FEATURES_REGISTRY } from '@/config/featuresRegistry';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { WRITE_OFFS_CONFIG } from '../config/module.config';
import { WRITE_OFF_DETAIL_CONFIG } from '../config/detail.config';
import {
  WRITE_OFFS_BASE_PATH,
  ERP_SALES_UTILS_URL,
  writeOffCrudApi,
} from '../../_shared/salesO2cApi';

describe('Write-offs Module (Phase 1.4 Arch B)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(WRITE_OFFS_CONFIG);

  testCrudApi(writeOffCrudApi, {
    basePath: WRITE_OFFS_BASE_PATH,
    utilsBasePath: ERP_SALES_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getHistory', 'getModelHistory', 'getUtils'],
  });

  it('registers ERP write-off permissions, dropdown filters, and workflow actions', async () => {
    const feat = FEATURES_REGISTRY[FEATURE_KEYS.WRITE_OFFS];
    expect(feat.isHrm).toBe(false);
    expect(feat.actions).toEqual(
      expect.arrayContaining([
        PERMISSIONS.VIEW,
        PERMISSIONS.APPROVE,
        PERMISSIONS.REVERSE,
        PERMISSIONS.CANCEL,
        PERMISSIONS.AUDIT_VIEW,
        PERMISSIONS.AUDIT_VIEW_MODEL,
      ])
    );

    expect(DROPDOWN_REGISTRY.erp_sales_write_off_status.isStatic).toBe(true);
    expect(DROPDOWN_REGISTRY.erp_sales_write_off_reason.isStatic).toBe(true);

    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ message: 'Posted' });
    await writeOffCrudApi.postAction(12, 'post', {});
    expect(postSpy).toHaveBeenCalledWith(`${WRITE_OFFS_BASE_PATH}/12/post/`, {});

    await writeOffCrudApi.postAction(12, 'reverse', { reason: 'Duplicate entry' });
    expect(postSpy).toHaveBeenCalledWith(`${WRITE_OFFS_BASE_PATH}/12/reverse/`, {
      reason: 'Duplicate entry',
    });

    await writeOffCrudApi.postAction(12, 'cancel', {});
    expect(postSpy).toHaveBeenCalledWith(`${WRITE_OFFS_BASE_PATH}/12/cancel/`, {});
  });

  it('defines a quick-view detailConfig with status & summary fields', () => {
    expect(WRITE_OFF_DETAIL_CONFIG.hasDetailsPage).toBe(false);
    expect(WRITE_OFF_DETAIL_CONFIG.title({ document_no: 'WO-0001' })).toContain('WO-0001');
    expect(WRITE_OFF_DETAIL_CONFIG.status({ status: 'POSTED' })).toBe('POSTED');
    expect(WRITE_OFF_DETAIL_CONFIG.sections[0].fields.length).toBeGreaterThanOrEqual(6);
  });
});
