import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, isErpPath, DROPDOWN_REGISTRY, FEATURE_KEYS } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { MATERIAL_ISSUE_CONFIG } from '../config/module.config';
import { MATERIAL_ISSUE_DETAIL_CONFIG } from '../config/detail.config';
import {
  MATERIAL_ISSUE_FREEFORM_SCHEMA,
  MATERIAL_ISSUE_REQ_SCHEMA,
  MATERIAL_ISSUE_GRN_SCHEMA,
  MATERIAL_ISSUE_HEADER_EDIT_SCHEMA,
  MATERIAL_ISSUE_LINE_SCHEMA,
  MATERIAL_ISSUE_REVERSE_SCHEMA,
} from '../config/form.config';
import {
  materialIssueApi,
  materialIssueBulkApi,
  MATERIAL_ISSUE_BULK_SPECS,
  MATERIAL_ISSUE_BASE_PATH,
  MATERIAL_ISSUE_UTILS_URL,
  MATERIAL_ISSUE_BULK_BASE_PATH,
  MATERIAL_ISSUE_EXPORT_PDF_URL,
} from '../utils/materialIssueApi';

describe('Material Issue Module (PR 3B)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(MATERIAL_ISSUE_CONFIG);

  testCrudApi(materialIssueApi, {
    basePath: MATERIAL_ISSUE_BASE_PATH,
    utilsBasePath: MATERIAL_ISSUE_UTILS_URL,
    client: erpHttp,
    updateMethod: 'patch',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(MATERIAL_ISSUE_FREEFORM_SCHEMA, {
    validPayload: {
      project_code: 'PRJ-01',
      warehouse_id: '3',
      cost_center_id: '2',
      issue_date: '2026-12-06',
      purpose: 'Site mobilization',
    },
    invalidCases: [
      {
        description: 'missing project_code',
        payload: { project_code: '', warehouse_id: '3', issue_date: '2026-12-06' },
        expectedPath: 'project_code',
      },
      {
        description: 'missing warehouse_id',
        payload: { project_code: 'PRJ-01', warehouse_id: '', issue_date: '2026-12-06' },
        expectedPath: 'warehouse_id',
      },
      {
        description: 'missing issue_date',
        payload: { project_code: 'PRJ-01', warehouse_id: '3', issue_date: '' },
        expectedPath: 'issue_date',
      },
    ],
  });

  testZodSchema(MATERIAL_ISSUE_REQ_SCHEMA, {
    validPayload: {
      project_code: 'PRJ-01',
      requisition_id: '55',
      issue_date: '2026-12-06',
      purpose: 'Foundation work',
    },
    invalidCases: [
      {
        description: 'missing requisition_id',
        payload: { project_code: 'PRJ-01', requisition_id: '', issue_date: '2026-12-06' },
        expectedPath: 'requisition_id',
      },
    ],
  });

  testZodSchema(MATERIAL_ISSUE_GRN_SCHEMA, {
    validPayload: {
      grn_id: '90',
      issue_date: '2026-12-06',
      project_code: 'PRJ-01',
    },
    invalidCases: [
      {
        description: 'missing grn_id',
        payload: { grn_id: '', issue_date: '2026-12-06' },
        expectedPath: 'grn_id',
      },
    ],
  });

  testZodSchema(MATERIAL_ISSUE_HEADER_EDIT_SCHEMA, {
    validPayload: { warehouse_id: '3', issue_date: '2026-12-06', purpose: 'Updated purpose' },
    invalidCases: [
      {
        description: 'missing warehouse_id',
        payload: { warehouse_id: '', issue_date: '2026-12-06' },
        expectedPath: 'warehouse_id',
      },
    ],
  });

  testZodSchema(MATERIAL_ISSUE_LINE_SCHEMA, {
    validPayload: {
      item_id: '14',
      quantity: 20,
      entered_uom_id: '2',
      bin_id: '4',
      batch_id: '8',
      serial_numbers_text: 'SN-1, SN-2',
    },
    invalidCases: [
      {
        description: 'missing item_id',
        payload: { item_id: '', quantity: 5 },
        expectedPath: 'item_id',
      },
      {
        description: 'non-positive quantity',
        payload: { item_id: '14', quantity: 0 },
        expectedPath: 'quantity',
      },
    ],
  });

  testZodSchema(MATERIAL_ISSUE_REVERSE_SCHEMA, {
    validPayload: { reversal_reason: 'Returned unused stock to store' },
    invalidCases: [
      {
        description: 'blank reversal_reason',
        payload: { reversal_reason: '  ' },
        expectedPath: 'reversal_reason',
      },
    ],
  });

  it('routes all 10 System B lookups, custom issue endpoints, PDF export, and 3 bulk specs', async () => {
    expect(isErpPath(MATERIAL_ISSUE_BASE_PATH)).toBe(true);
    expect(MATERIAL_ISSUE_CONFIG.featureKey).toBe(FEATURE_KEYS.MATERIAL_ISSUE);
    expect(MATERIAL_ISSUE_CONFIG.modelName).toBe('Material Issue');
    expect(MATERIAL_ISSUE_DETAIL_CONFIG.guideId).toBe('material-issue/detail');

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});
    const patchSpy = vi.spyOn(erpHttp, 'patch').mockResolvedValue({});
    const deleteSpy = vi.spyOn(erpHttp, 'delete').mockResolvedValue(null);

    await materialIssueApi.lookups.companies('Tech', 1);
    await materialIssueApi.lookups.projects({ company_id: 1 });
    await materialIssueApi.lookups.warehouses({ company_id: 1, project: 'PRJ-01' });
    await materialIssueApi.lookups.costCenters({ company_id: 1, project: 'PRJ-01' });
    await materialIssueApi.lookups.requisitions({ company_id: 1, project: 'PRJ-01' });
    await materialIssueApi.lookups.purchaseOrders({ company_id: 1 });
    await materialIssueApi.lookups.grns({ company_id: 1 });
    await materialIssueApi.lookups.items({ company_id: 1 });
    await materialIssueApi.lookups.bins({ company_id: 1, warehouse: 3 });
    await materialIssueApi.lookups.batches({ company_id: 1, item: 14 });

    for (const slug of [
      'companies',
      'projects',
      'warehouses',
      'cost-centers',
      'requisitions',
      'purchase-orders',
      'grns',
      'items',
      'bins',
      'batches',
    ]) {
      expect(getSpy).toHaveBeenCalledWith(
        `${MATERIAL_ISSUE_BASE_PATH}/lookups/${slug}/`,
        expect.anything()
      );
    }

    await materialIssueApi.fetchLines(33, 25, 2, 'pipe');
    expect(getSpy).toHaveBeenCalledWith(`${MATERIAL_ISSUE_BASE_PATH}/33/fetch-lines/`, {
      params: { page_size: 25, page: 2, search: 'pipe' },
    });

    await materialIssueApi.issuableGrnLines(90);
    expect(getSpy).toHaveBeenCalledWith(`${MATERIAL_ISSUE_BASE_PATH}/issuable-grn-lines/`, {
      params: { grn: 90 },
    });

    await materialIssueApi.createFromRequisition({ requisition_id: 55 });
    expect(postSpy).toHaveBeenCalledWith(`${MATERIAL_ISSUE_BASE_PATH}/create-from-requisition/`, {
      requisition_id: 55,
    });

    await materialIssueApi.createFromGrn({ grn_id: 90, lines: [] });
    expect(postSpy).toHaveBeenCalledWith(`${MATERIAL_ISSUE_BASE_PATH}/create-from-grn/`, {
      grn_id: 90,
      lines: [],
    });

    await materialIssueApi.addLine(33, { item_id: 14, quantity: 4 });
    expect(postSpy).toHaveBeenCalledWith(`${MATERIAL_ISSUE_BASE_PATH}/33/lines/add/`, {
      item_id: 14,
      quantity: 4,
    });

    await materialIssueApi.updateLine(33, 7, { quantity: 5 });
    expect(patchSpy).toHaveBeenCalledWith(`${MATERIAL_ISSUE_BASE_PATH}/33/lines/7/update/`, {
      quantity: 5,
    });

    await materialIssueApi.deleteLine(33, 7);
    expect(deleteSpy).toHaveBeenCalledWith(`${MATERIAL_ISSUE_BASE_PATH}/33/lines/7/delete/`);

    await materialIssueApi.submit(33);
    await materialIssueApi.reject(33, 'Insufficient budget');
    await materialIssueApi.reverse(33, 'Issued in error');
    expect(postSpy).toHaveBeenCalledWith(`${MATERIAL_ISSUE_BASE_PATH}/33/submit-approval/`, {});
    expect(postSpy).toHaveBeenCalledWith(`${MATERIAL_ISSUE_BASE_PATH}/33/reject/`, {
      rejection_reason: 'Insufficient budget',
    });
    expect(postSpy).toHaveBeenCalledWith(`${MATERIAL_ISSUE_BASE_PATH}/33/reverse/`, {
      reversal_reason: 'Issued in error',
    });

    await materialIssueApi.exportPdf(33);
    expect(getSpy).toHaveBeenCalledWith(MATERIAL_ISSUE_EXPORT_PDF_URL, {
      params: { issue_id: 33 },
      responseType: 'blob',
      rawResponse: true,
    });

    await materialIssueApi.getHistory(33);
    await materialIssueApi.getModelHistory({ company_id: 1 });
    expect(getSpy).toHaveBeenCalledWith(`${MATERIAL_ISSUE_BASE_PATH}/33/get-history/`);
    expect(getSpy).toHaveBeenCalledWith(`${MATERIAL_ISSUE_BASE_PATH}/get-model-history/`, {
      params: { company_id: 1 },
    });

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, headers: new Headers(), json: async () => ({ submitted: 3 }) });

    expect(MATERIAL_ISSUE_BULK_SPECS).toEqual({
      freeform: 'material-issue-freeform',
      requisition: 'material-issue-requisition',
      grn: 'material-issue-grn',
    });

    await materialIssueBulkApi.bulkSubmit({
      companyId: '1',
      spec: MATERIAL_ISSUE_BULK_SPECS.freeform,
      ids: [10, 11, 12],
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining(`${MATERIAL_ISSUE_BULK_BASE_PATH}/bulk-submit/`),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          company_id: '1',
          spec: 'material-issue-freeform',
          ids: [10, 11, 12],
        }),
      })
    );
  });

  it('verifies System B lookup dependency config in DROPDOWN_REGISTRY', () => {
    expect(DROPDOWN_REGISTRY.erp_inv_mi_warehouse).toMatchObject({
      protocol: 'lookup',
      optionalDependencies: { project: 'project' },
    });
    expect(DROPDOWN_REGISTRY.erp_inv_mi_cost_center).toMatchObject({
      protocol: 'lookup',
      optionalDependencies: { project: 'project' },
    });
    expect(DROPDOWN_REGISTRY.erp_inv_mi_requisition).toMatchObject({
      protocol: 'lookup',
      optionalDependencies: { project: 'project' },
    });
    expect(DROPDOWN_REGISTRY.erp_inv_mi_bin).toMatchObject({
      protocol: 'lookup',
      optionalDependencies: { warehouse: 'warehouse' },
    });
    expect(DROPDOWN_REGISTRY.erp_inv_mi_batch).toMatchObject({
      protocol: 'lookup',
      optionalDependencies: { item: 'item' },
    });
  });
});
