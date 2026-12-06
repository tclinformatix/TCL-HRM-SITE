import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { MY_ASSET_RETURN_REQUESTS_CONFIG } from '../config/module.config';
import { MY_ASSET_RETURN_REQUESTS_DETAIL_CONFIG } from '../config/detail.config';
import {
  assetReturnRequestCreateSchema,
  assetReturnRequestEditSchema,
  normalizeAssetReturnRequestPayload,
} from '../config/form.config';
import {
  assetReturnRequestApi,
  MY_ASSET_RETURN_REQUEST_BASE_PATH,
  MY_ASSET_RETURN_REQUEST_UTILS_URL,
} from '../utils/assetReturnRequestApi';

describe('My Asset Return Requests Module (PR 2B)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(MY_ASSET_RETURN_REQUESTS_CONFIG);

  testCrudApi(assetReturnRequestApi, {
    basePath: MY_ASSET_RETURN_REQUEST_BASE_PATH,
    utilsBasePath: MY_ASSET_RETURN_REQUEST_UTILS_URL,
    client: erpHttp,
    updateMethod: 'patch',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(assetReturnRequestCreateSchema, {
    validPayload: {
      company: 'comp-1',
      category_id: '2',
      sub_category_id: '5',
      assignment: '88',
      condition: 'Good working condition',
      reason: 'Project completed',
    },
    invalidCases: [
      {
        description: 'missing assignment',
        payload: { assignment: '', condition: 'Good', reason: 'Done' },
        expectedPath: 'assignment',
      },
      {
        description: 'missing condition',
        payload: { assignment: '88', condition: '', reason: 'Done' },
        expectedPath: 'condition',
      },
      {
        description: 'missing reason',
        payload: { assignment: '88', condition: 'Good', reason: '' },
        expectedPath: 'reason',
      },
    ],
  });

  testZodSchema(assetReturnRequestEditSchema, {
    validPayload: {
      condition: 'Minor scratch on lid',
      reason: 'Upgrading hardware',
    },
    invalidCases: [
      {
        description: 'empty condition on edit',
        payload: { condition: '', reason: 'Upgrading hardware' },
        expectedPath: 'condition',
      },
      {
        description: 'empty reason on edit',
        payload: { condition: 'Clean', reason: '' },
        expectedPath: 'reason',
      },
    ],
  });

  it('uses self-service my-asset-return-request history paths and normalizes payloads', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});

    expect(MY_ASSET_RETURN_REQUESTS_CONFIG.isHrm).toBe(false);
    expect(MY_ASSET_RETURN_REQUESTS_CONFIG.rowKey).toBe('pk');
    expect(MY_ASSET_RETURN_REQUESTS_CONFIG.idParam).toBe('id');
    expect(MY_ASSET_RETURN_REQUESTS_CONFIG.basePath).toBe(
      '/asset-management/my-asset-return-requests'
    );
    expect(MY_ASSET_RETURN_REQUESTS_DETAIL_CONFIG.guideId).toBe(
      'my-asset-return-requests/detail'
    );

    await assetReturnRequestApi.getHistory(77);
    expect(getSpy).toHaveBeenCalledWith(
      `${MY_ASSET_RETURN_REQUEST_BASE_PATH}/77/get-asset-return-request-history/`
    );

    await assetReturnRequestApi.getModelHistory({ company_id: 'comp-1' });
    expect(getSpy).toHaveBeenCalledWith(
      `${MY_ASSET_RETURN_REQUEST_BASE_PATH}/get-asset-return-request-model-history/`,
      { params: { company_id: 'comp-1' } }
    );

    expect(
      normalizeAssetReturnRequestPayload(
        {
          company: 'comp-1',
          category_id: '2',
          sub_category_id: '5',
          assignment: '88',
          condition: ' Good ',
          reason: ' Finished project ',
        },
        { isEdit: false }
      )
    ).toEqual({
      assignment: 88,
      condition: 'Good',
      reason: 'Finished project',
    });

    const editPayload = normalizeAssetReturnRequestPayload(
      {
        assignment: '88',
        condition: ' Fair ',
        reason: ' Transferring team ',
      },
      { isEdit: true }
    );
    expect(editPayload).toEqual({
      condition: 'Fair',
      reason: 'Transferring team',
    });
    expect(editPayload.assignment).toBeUndefined();
  });
});
