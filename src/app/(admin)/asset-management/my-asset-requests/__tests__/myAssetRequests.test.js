import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { MY_ASSET_REQUESTS_CONFIG } from '../config/module.config';
import { MY_ASSET_REQUESTS_DETAIL_CONFIG } from '../config/detail.config';
import {
  assetRequestCreateSchema,
  assetRequestUpdateSchema,
  getTodayDhaka,
  normalizeAssetRequestPayload,
} from '../config/form.config';
import {
  assetRequestApi,
  MY_ASSET_REQUEST_BASE_PATH,
  MY_ASSET_REQUEST_UTILS_URL,
} from '../utils/assetRequestApi';

describe('My Asset Requests Module (PR 2B)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(MY_ASSET_REQUESTS_CONFIG);

  testCrudApi(assetRequestApi, {
    basePath: MY_ASSET_REQUEST_BASE_PATH,
    utilsBasePath: MY_ASSET_REQUEST_UTILS_URL,
    client: erpHttp,
    updateMethod: 'patch',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  const today = getTodayDhaka();

  testZodSchema(assetRequestCreateSchema, {
    validPayload: {
      company: 'comp-uuid-1',
      category: '2',
      sub_category: '9',
      request_type: 'PROJECT',
      project: 'PRJ-01',
      quantity: '2',
      required_date: '2099-12-31',
      duration_type: 'TEMPORARY',
      duration_months: '6',
      description: 'Need two field tablets for site survey',
      justification: 'Survey schedule starts next week',
    },
    invalidCases: [
      {
        description: 'missing company',
        payload: {
          company: '',
          category: '2',
          sub_category: '9',
          request_type: 'PERSONAL',
          quantity: '1',
          required_date: today,
          duration_type: 'PERMANENT',
          description: 'Laptop needed',
        },
        expectedPath: 'company',
      },
      {
        description: 'missing sub_category',
        payload: {
          company: 'comp-1',
          category: '2',
          sub_category: '',
          request_type: 'PERSONAL',
          quantity: '1',
          required_date: today,
          duration_type: 'PERMANENT',
          description: 'Laptop needed',
        },
        expectedPath: 'sub_category',
      },
      {
        description: 'PROJECT request without project',
        payload: {
          company: 'comp-1',
          category: '2',
          sub_category: '9',
          request_type: 'PROJECT',
          project: '',
          quantity: '1',
          required_date: today,
          duration_type: 'PERMANENT',
          description: 'Site generator',
          justification: 'Site power backup',
        },
        expectedPath: 'project',
      },
      {
        description: 'TEMPORARY request without duration_months',
        payload: {
          company: 'comp-1',
          category: '2',
          sub_category: '9',
          request_type: 'PERSONAL',
          quantity: '1',
          required_date: today,
          duration_type: 'TEMPORARY',
          duration_months: '',
          description: 'Loaner laptop',
          justification: 'Temporary field assignment',
        },
        expectedPath: 'duration_months',
      },
      {
        description: 'past required_date',
        payload: {
          company: 'comp-1',
          category: '2',
          sub_category: '9',
          request_type: 'PERSONAL',
          quantity: '1',
          required_date: '2020-01-01',
          duration_type: 'PERMANENT',
          description: 'Monitor',
          justification: 'Replacement needed',
        },
        expectedPath: 'required_date',
      },
      {
        description: 'missing business justification',
        payload: {
          company: 'comp-1',
          category: '2',
          sub_category: '9',
          request_type: 'PERSONAL',
          quantity: '1',
          required_date: today,
          duration_type: 'PERMANENT',
          description: 'Monitor',
          justification: '',
        },
        expectedPath: 'justification',
      },
    ],
  });

  testZodSchema(assetRequestUpdateSchema, {
    validPayload: {
      request_type: 'PERSONAL',
      project: '',
      quantity: '1',
      required_date: '2099-06-01',
      duration_type: 'PERMANENT',
      duration_months: '',
      description: 'Updated laptop specification',
      justification: 'Revised budget',
    },
    invalidCases: [
      {
        description: 'missing description on update',
        payload: {
          request_type: 'PERSONAL',
          quantity: '1',
          required_date: '2099-06-01',
          duration_type: 'PERMANENT',
          description: '',
        },
        expectedPath: 'description',
      },
    ],
  });

  it('calls ERP submit, resubmit, history, and modelHistory endpoints on erpHttp', async () => {
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});

    await assetRequestApi.submit(14);
    expect(postSpy).toHaveBeenCalledWith(`${MY_ASSET_REQUEST_BASE_PATH}/14/submit/`, {});

    await assetRequestApi.resubmit(14);
    expect(postSpy).toHaveBeenCalledWith(`${MY_ASSET_REQUEST_BASE_PATH}/14/resubmit/`, {});

    await assetRequestApi.getHistory(14);
    expect(getSpy).toHaveBeenCalledWith(
      `${MY_ASSET_REQUEST_BASE_PATH}/14/get-asset-request-history/`
    );

    await assetRequestApi.getModelHistory({ company_id: 'comp-1' });
    expect(getSpy).toHaveBeenCalledWith(
      `${MY_ASSET_REQUEST_BASE_PATH}/get-asset-request-model-history/`,
      { params: { company_id: 'comp-1' } }
    );
  });

  it('normalizes create vs edit payloads and enforces erp_asset_project project_code filter', () => {
    expect(MY_ASSET_REQUESTS_CONFIG.isHrm).toBe(false);
    expect(MY_ASSET_REQUESTS_DETAIL_CONFIG.guideId).toBe('my-asset-requests/detail');
    expect(MY_ASSET_REQUESTS_CONFIG.filterKeys).toContain('erp_asset_project');

    const created = normalizeAssetRequestPayload(
      {
        company: 'comp-1',
        category: '2',
        sub_category: '9',
        request_type: 'PERSONAL',
        project: 'PRJ-99',
        quantity: '3',
        required_date: '2099-12-31',
        duration_type: 'PERMANENT',
        duration_months: '5',
        description: ' Office chair ',
        justification: ' Ergonomic need ',
      },
      { isEdit: false }
    );
    expect(created).toEqual({
      company: 'comp-1',
      sub_category: 9,
      request_type: 'PERSONAL',
      project: null,
      quantity: 3,
      required_date: '2099-12-31',
      duration_type: 'PERMANENT',
      duration_months: null,
      description: 'Office chair',
      justification: 'Ergonomic need',
    });

    const edited = normalizeAssetRequestPayload(
      {
        company: 'comp-1',
        sub_category: '9',
        request_type: 'PROJECT',
        project: 'PRJ-05',
        quantity: '2',
        required_date: '2099-11-15',
        duration_type: 'TEMPORARY',
        duration_months: '4',
        description: ' Drill ',
        justification: '',
      },
      { isEdit: true }
    );
    expect(edited.company).toBeUndefined();
    expect(edited.sub_category).toBeUndefined();
    expect(edited).toMatchObject({
      request_type: 'PROJECT',
      project: 'PRJ-05',
      quantity: 2,
      duration_type: 'TEMPORARY',
      duration_months: 4,
      description: 'Drill',
      justification: '',
    });
  });
});
