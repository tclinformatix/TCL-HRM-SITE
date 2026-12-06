import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, isErpPath, DROPDOWN_REGISTRY, FEATURE_KEYS } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { QC_INSPECTION_CONFIG } from '../config/module.config';
import { QC_INSPECTION_DETAIL_CONFIG } from '../config/detail.config';
import { QC_CREATE_SCHEMA, validateQcResultLines } from '../config/form.config';
import {
  qcApi,
  qcBulkApi,
  QC_BULK_SPEC,
  QC_BASE_PATH,
  QC_UTILS_URL,
  QC_BULK_BASE_PATH,
  QC_EXPORT_PDF_URL,
} from '../utils/qcApi';

describe('QC Inspection Module (PR 3B)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(QC_INSPECTION_CONFIG);

  testCrudApi(qcApi, {
    basePath: QC_BASE_PATH,
    utilsBasePath: QC_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'getUtils'],
  });

  testZodSchema(QC_CREATE_SCHEMA, {
    validPayload: { grn_id: '45' },
    invalidCases: [
      {
        description: 'empty grn_id',
        payload: { grn_id: '' },
        expectedPath: 'grn_id',
      },
    ],
  });

  it('validates inline QC result line quantities and dispositions', () => {
    expect(
      validateQcResultLines([
        {
          line_id: 1,
          item_name: 'Cement Bag',
          received_quantity: 100,
          inspected_quantity: 100,
          accepted_quantity: 95,
          rejected_quantity: 5,
          disposition: 'RETURN',
        },
      ])
    ).toBeNull();

    expect(
      validateQcResultLines([
        {
          line_id: 1,
          item_name: 'Cement Bag',
          received_quantity: 10,
          inspected_quantity: 12,
          accepted_quantity: 12,
          rejected_quantity: 0,
          disposition: 'ACCEPT',
        },
      ])
    ).toMatch(/cannot exceed received quantity/i);

    expect(
      validateQcResultLines([
        {
          line_id: 1,
          item_name: 'Cement Bag',
          received_quantity: 10,
          inspected_quantity: 10,
          accepted_quantity: 7,
          rejected_quantity: 2,
          disposition: 'ACCEPT',
        },
      ])
    ).toMatch(/sum of accepted and rejected/i);

    expect(
      validateQcResultLines([
        {
          line_id: 1,
          item_name: 'Cement Bag',
          received_quantity: 10,
          inspected_quantity: 10,
          accepted_quantity: 10,
          rejected_quantity: 0,
          disposition: '',
        },
      ])
    ).toMatch(/select a disposition/i);
  });

  it('calls create-from-grn, record-result, approval, PDF export, and bulk-submit endpoints', async () => {
    expect(isErpPath(QC_BASE_PATH)).toBe(true);
    expect(QC_INSPECTION_CONFIG.featureKey).toBe(FEATURE_KEYS.QC_INSPECTION);
    expect(QC_INSPECTION_CONFIG.modelName).toBe('QC Inspection');
    expect(QC_INSPECTION_DETAIL_CONFIG.guideId).toBe('qc-inspection/detail');

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});

    await qcApi.create('45');
    expect(postSpy).toHaveBeenCalledWith(`${QC_BASE_PATH}/create-from-grn/`, { grn_id: '45' });

    await qcApi.create({ grn_id: '46' });
    expect(postSpy).toHaveBeenCalledWith(`${QC_BASE_PATH}/create-from-grn/`, { grn_id: '46' });

    await qcApi.getUtils(1);
    expect(getSpy).toHaveBeenCalledWith(QC_UTILS_URL, {
      params: { company_id: 1, static: 'true', grn: 'true' },
    });

    await qcApi.recordResult(88, { lines: [], notes: 'Sample OK' });
    expect(postSpy).toHaveBeenCalledWith(`${QC_BASE_PATH}/88/record-result/`, {
      lines: [],
      notes: 'Sample OK',
    });

    await qcApi.submit(88);
    expect(postSpy).toHaveBeenCalledWith(`${QC_BASE_PATH}/88/submit-approval/`, {});

    await qcApi.reject(88, 'Retest required');
    expect(postSpy).toHaveBeenCalledWith(`${QC_BASE_PATH}/88/reject/`, {
      rejection_reason: 'Retest required',
    });

    await qcApi.exportPdf(88);
    expect(getSpy).toHaveBeenCalledWith(QC_EXPORT_PDF_URL, {
      params: { qc_id: 88 },
      responseType: 'blob',
      rawResponse: true,
    });

    await qcApi.getHistory(88);
    await qcApi.getModelHistory({ company_id: 1 });
    expect(getSpy).toHaveBeenCalledWith(`${QC_BASE_PATH}/88/get-qc-history/`);
    expect(getSpy).toHaveBeenCalledWith(`${QC_BASE_PATH}/get-qc-model-history/`, {
      params: { company_id: 1 },
    });

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, headers: new Headers(), json: async () => ({ submitted: 1 }) });

    await qcBulkApi.bulkSubmit({ companyId: '1', spec: QC_BULK_SPEC, ids: [88] });
    expect(QC_BULK_SPEC).toBe('qc-results');
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining(`${QC_BULK_BASE_PATH}/bulk-submit/`),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ company_id: '1', spec: 'qc-results', ids: [88] }),
      })
    );
  });

  it('verifies QC dropdown registry entries', () => {
    expect(DROPDOWN_REGISTRY.erp_inv_qc_status).toMatchObject({
      isStatic: true,
      responseKey: 'qc_inspection_status',
      queryParamKey: 'status',
    });
    expect(DROPDOWN_REGISTRY.erp_inv_qc_grn).toMatchObject({
      apiKey: 'grn',
      responseKey: 'grn',
      searchParam: 'grn_search',
      pageParam: 'grn_page',
    });
  });
});
