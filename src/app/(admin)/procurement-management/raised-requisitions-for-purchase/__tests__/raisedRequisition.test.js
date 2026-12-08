import { describe, it, expect, vi, afterEach } from 'vitest';
import { DROPDOWN_REGISTRY, FEATURE_KEYS, erpHttp, isErpPath } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { RAISED_REQUISITION_CONFIG } from '../config/module.config';
import { RAISED_REQUISITION_DETAIL_CONFIG } from '../config/detail.config';
import {
  RAISED_REQUISITION_EDIT_FORM_CONFIG,
  RAISED_REQUISITION_EDIT_SCHEMA,
  RAISE_REQUISITION_FORM_TEST_CASES,
  RAISE_REQUISITION_SCHEMA,
  toRaiseRequisitionPayload,
} from '../config/form.config';
import {
  RAISED_REQUISITION_BASE_PATH,
  RAISED_REQUISITION_UTILS_PATH,
  raisedRequisitionApi,
} from '../utils/raisedRequisitionApi';

describe('Raised Requisitions For Purchase Module (PR 4A)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(RAISED_REQUISITION_CONFIG);

  testCrudApi(raisedRequisitionApi, {
    basePath: RAISED_REQUISITION_BASE_PATH,
    utilsBasePath: RAISED_REQUISITION_UTILS_PATH,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(RAISE_REQUISITION_SCHEMA, {
    validPayload: RAISE_REQUISITION_FORM_TEST_CASES.validPayload,
    invalidCases: [
      {
        description: 'missing requisition_id',
        payload: RAISE_REQUISITION_FORM_TEST_CASES.invalidCases[0].data,
        expectedPath: 'requisition_id',
      },
      {
        description: 'partial raise with empty line_item_ids',
        payload: RAISE_REQUISITION_FORM_TEST_CASES.invalidCases[1].data,
        expectedPath: 'line_item_ids',
      },
    ],
  });

  testZodSchema(RAISED_REQUISITION_EDIT_SCHEMA, {
    validPayload: { remarks: 'Updated procurement note' },
    invalidCases: [],
  });

  it('routes MetadataBuilder utils, requisition_lines flag, status history, and payload normalization', async () => {
    expect(isErpPath(RAISED_REQUISITION_BASE_PATH)).toBe(true);
    expect(RAISED_REQUISITION_CONFIG.featureKey).toBe(
      FEATURE_KEYS.RAISED_REQUISITIONS_FOR_PURCHASE
    );
    expect(RAISED_REQUISITION_CONFIG.isHrm).toBe(false);
    expect(RAISED_REQUISITION_DETAIL_CONFIG.guideId).toBe(
      'raised-requisitions-for-purchase/detail'
    );
    expect(DROPDOWN_REGISTRY.erp_proc_raised_status).toBeDefined();
    expect(DROPDOWN_REGISTRY.erp_proc_raised_requisition).toBeDefined();

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});

    await raisedRequisitionApi.getUtils({
      companyId: 'comp-1',
      requisitionId: 'req-10',
    });
    expect(getSpy).toHaveBeenCalledWith(
      RAISED_REQUISITION_UTILS_PATH,
      expect.objectContaining({
        params: expect.objectContaining({
          company_id: 'comp-1',
          requisition_id: 'req-10',
          requisition_lines: 'true',
        }),
      })
    );

    await raisedRequisitionApi.getStatusHistory(77);
    expect(getSpy).toHaveBeenCalledWith(
      `${RAISED_REQUISITION_BASE_PATH}/77/status-history/`
    );

    await raisedRequisitionApi.getModelHistory();
    expect(getSpy).toHaveBeenCalledWith(
      `${RAISED_REQUISITION_BASE_PATH}/get-requisition-raised-for-po-model-history/`,
      expect.anything()
    );

    expect(
      toRaiseRequisitionPayload({
        requisition_id: 'req-1',
        raise_entire: true,
        line_item_ids: ['1', '2'],
        remarks: 'All lines',
      })
    ).toEqual({
      requisition_id: 'req-1',
      raise_entire: true,
      remarks: 'All lines',
    });

    expect(
      toRaiseRequisitionPayload({
        requisition_id: 'req-1',
        raise_entire: false,
        line_item_ids: [101, 102],
        remarks: 'Partial',
      })
    ).toEqual({
      requisition_id: 'req-1',
      raise_entire: false,
      line_item_ids: ['101', '102'],
      remarks: 'Partial',
    });

    expect(RAISED_REQUISITION_EDIT_FORM_CONFIG.fields.map((f) => f.name)).toEqual(['remarks']);
    expect(
      RAISED_REQUISITION_EDIT_FORM_CONFIG.transformSubmit({ remarks: 'Note' })
    ).toEqual({ remarks: 'Note' });
  });
});
