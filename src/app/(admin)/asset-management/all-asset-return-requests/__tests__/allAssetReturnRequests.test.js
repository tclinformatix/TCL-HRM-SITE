import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, FEATURE_KEYS } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { ALL_ASSET_RETURN_REQUESTS_CONFIG } from '../config/module.config';
import { ALL_ASSET_RETURN_REQUESTS_DETAIL_CONFIG } from '../config/detail.config';
import {
  assetReturnRequestApi,
  ALL_ASSET_RETURN_REQUEST_BASE_PATH,
  ALL_ASSET_RETURN_REQUEST_UTILS_URL,
} from '../utils/assetReturnRequestApi';

describe('All Asset Return Requests Module (PR 2B)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(ALL_ASSET_RETURN_REQUESTS_CONFIG);

  testCrudApi(assetReturnRequestApi, {
    basePath: ALL_ASSET_RETURN_REQUEST_BASE_PATH,
    utilsBasePath: ALL_ASSET_RETURN_REQUEST_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'getUtils'],
  });

  it('calls ERP history endpoints and enforces pk + ERP Signatory contracts', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});

    expect(ALL_ASSET_RETURN_REQUESTS_CONFIG.featureKey).toBe(
      FEATURE_KEYS.ALL_ASSET_RETURN_REQUESTS
    );
    expect(ALL_ASSET_RETURN_REQUESTS_CONFIG.featureKey).toBe('asset-return-request');
    expect(ALL_ASSET_RETURN_REQUESTS_CONFIG.isHrm).toBe(false);
    expect(ALL_ASSET_RETURN_REQUESTS_CONFIG.idParam).toBe('pk');
    expect(ALL_ASSET_RETURN_REQUESTS_CONFIG.rowKey).toBe('pk');
    expect(ALL_ASSET_RETURN_REQUESTS_CONFIG.basePath).toBe(
      '/asset-management/all-asset-return-requests'
    );
    expect(ALL_ASSET_RETURN_REQUESTS_CONFIG.guideId).toBe('all-asset-return-requests');
    expect(ALL_ASSET_RETURN_REQUESTS_DETAIL_CONFIG.guideId).toBe(
      'all-asset-return-requests/detail'
    );

    await assetReturnRequestApi.getHistory(42);
    expect(getSpy).toHaveBeenCalledWith(
      `${ALL_ASSET_RETURN_REQUEST_BASE_PATH}/42/get-asset-return-request-history/`
    );

    await assetReturnRequestApi.getModelHistory({ company_id: 'comp-1' });
    expect(getSpy).toHaveBeenCalledWith(
      `${ALL_ASSET_RETURN_REQUEST_BASE_PATH}/get-asset-return-request-model-history/`,
      { params: { company_id: 'comp-1' } }
    );
  });
});
