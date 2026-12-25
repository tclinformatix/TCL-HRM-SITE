import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { ALL_ASSET_REQUESTS_CONFIG } from '../config/module.config';
import { ALL_ASSET_REQUESTS_DETAIL_CONFIG } from '../config/detail.config';
import { assetAssignSchema, normalizeAssetAssignPayload } from '../config/form.config';
import {
  allAssetRequestApi,
  ALL_ASSET_REQUEST_BASE_PATH,
  ALL_ASSET_REQUEST_UTILS_URL,
} from '../utils/allAssetRequestApi';

describe('All Asset Requests Module (PR 2B)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(ALL_ASSET_REQUESTS_CONFIG);

  testCrudApi(allAssetRequestApi, {
    basePath: ALL_ASSET_REQUEST_BASE_PATH,
    utilsBasePath: ALL_ASSET_REQUEST_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'getUtils'],
  });

  testZodSchema(assetAssignSchema, {
    validPayload: {
      asset: '5',
      assigned_to: '2026-12-31',
      location: '2',
      condition: 'New',
      notes: 'Issued from main store',
    },
    invalidCases: [
      {
        description: 'missing asset',
        payload: { asset: '' },
        expectedPath: 'asset',
      },
      {
        description: 'non-positive asset id',
        payload: { asset: '0' },
        expectedPath: 'asset',
      },
    ],
  });

  it('calls ERP assign, remove, history, and modelHistory endpoints on erpHttp', async () => {
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});

    await allAssetRequestApi.assign(17, { asset: 5, location: 2, condition: 'Good' });
    expect(postSpy).toHaveBeenCalledWith(`${ALL_ASSET_REQUEST_BASE_PATH}/17/assign/`, {
      asset: 5,
      location: 2,
      condition: 'Good',
    });

    await allAssetRequestApi.remove(33);
    expect(postSpy).toHaveBeenCalledWith(`${ALL_ASSET_REQUEST_BASE_PATH}/33/remove/`, {});

    await allAssetRequestApi.getHistory(17);
    expect(getSpy).toHaveBeenCalledWith(
      `${ALL_ASSET_REQUEST_BASE_PATH}/17/get-asset-request-history/`
    );

    await allAssetRequestApi.getModelHistory({ company_id: 'c-1' });
    expect(getSpy).toHaveBeenCalledWith(
      `${ALL_ASSET_REQUEST_BASE_PATH}/get-asset-request-model-history/`,
      { params: { company_id: 'c-1' } }
    );
  });

  it('normalizes assign payload cleanly and exposes detail/filter contracts', () => {
    expect(ALL_ASSET_REQUESTS_CONFIG.isHrm).toBe(false);
    expect(ALL_ASSET_REQUESTS_DETAIL_CONFIG.guideId).toBe('all-asset-requests/detail');
    expect(ALL_ASSET_REQUESTS_CONFIG.filterKeys).toEqual([
      'erp_asset_request_status',
      'erp_asset_request_type',
      'erp_asset_duration_type',
      'erp_asset_category',
      'erp_asset_request_sub_category',
      'erp_asset_project',
    ]);

    expect(
      normalizeAssetAssignPayload({
        asset: '12',
        assigned_to: '',
        location: '4',
        condition: ' Mint ',
        notes: '',
      })
    ).toEqual({
      asset: 12,
      location: 4,
      condition: 'Mint',
    });
  });

  it('exports declarative ASSET_ASSIGN_FORM_CONFIG and /utils/ static dropdown configs for self-service requests', async () => {
    const { ASSET_ASSIGN_FORM_CONFIG } = await import('../config/form.config');
    const { getDropdownConfig } = await import('@/core');

    expect(ASSET_ASSIGN_FORM_CONFIG.fields.some((f) => f.name === 'asset')).toBe(true);
    expect(ASSET_ASSIGN_FORM_CONFIG.transformSubmit({ asset: '7', location: '' })).toEqual({
      asset: 7,
    });
    expect(getDropdownConfig('erp_my_asset_request_type')?.isStatic).toBe(true);
    expect(getDropdownConfig('erp_my_asset_request_type')?.responseKey).toBe('request_type');
    expect(getDropdownConfig('erp_my_asset_duration_type')?.isStatic).toBe(true);
    expect(getDropdownConfig('erp_my_asset_duration_type')?.responseKey).toBe('duration_type');
  });
});
