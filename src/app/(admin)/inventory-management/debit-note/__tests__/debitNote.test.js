import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, isErpPath, DROPDOWN_REGISTRY, FEATURE_KEYS } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { DEBIT_NOTE_CONFIG } from '../config/module.config';
import { DEBIT_NOTE_DETAIL_CONFIG } from '../config/detail.config';
import {
  debitNoteApi,
  DEBIT_NOTE_BASE_PATH,
  DEBIT_NOTE_UTILS_URL,
} from '../../qc-inspection/utils/debitNoteApi';

describe('Debit Note Module (PR 3B)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(DEBIT_NOTE_CONFIG);

  testCrudApi(debitNoteApi, {
    basePath: DEBIT_NOTE_BASE_PATH,
    utilsBasePath: DEBIT_NOTE_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'getUtils'],
  });

  it('routes debit note workflow and history endpoints through erpHttp', async () => {
    expect(isErpPath(DEBIT_NOTE_BASE_PATH)).toBe(true);
    expect(DEBIT_NOTE_CONFIG.featureKey).toBe(FEATURE_KEYS.DEBIT_NOTE);
    expect(DEBIT_NOTE_CONFIG.modelName).toBe('Debit Note');
    expect(DEBIT_NOTE_DETAIL_CONFIG.guideId).toBe('debit-note/detail');

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});

    await debitNoteApi.submit(34);
    expect(postSpy).toHaveBeenCalledWith(`${DEBIT_NOTE_BASE_PATH}/34/submit-approval/`, {});

    await debitNoteApi.reject(34, 'Rate dispute');
    expect(postSpy).toHaveBeenCalledWith(`${DEBIT_NOTE_BASE_PATH}/34/reject/`, {
      rejection_reason: 'Rate dispute',
    });

    await debitNoteApi.getHistory(34);
    await debitNoteApi.getModelHistory({ company_id: 1 });
    await debitNoteApi.getLineHistory(9);
    await debitNoteApi.getLineModelHistory({ company_id: 1 });

    expect(getSpy).toHaveBeenCalledWith(`${DEBIT_NOTE_BASE_PATH}/34/get-debit-note-history/`);
    expect(getSpy).toHaveBeenCalledWith(`${DEBIT_NOTE_BASE_PATH}/get-debit-note-model-history/`, {
      params: { company_id: 1 },
    });
    expect(getSpy).toHaveBeenCalledWith(`${DEBIT_NOTE_BASE_PATH}/9/get-line-history/`);
    expect(getSpy).toHaveBeenCalledWith(`${DEBIT_NOTE_BASE_PATH}/get-line-model-history/`, {
      params: { company_id: 1 },
    });
  });

  it('verifies Debit Note dropdown registry contracts', () => {
    expect(DROPDOWN_REGISTRY.erp_inv_dn_status).toMatchObject({
      isStatic: true,
      responseKey: 'debit_note_status',
      queryParamKey: 'status',
    });
    expect(DROPDOWN_REGISTRY.erp_inv_dn_reason).toMatchObject({
      isStatic: true,
      responseKey: 'debit_note_reason_type',
      queryParamKey: 'reason_type',
    });
    expect(DROPDOWN_REGISTRY.erp_inv_dn_supplier).toMatchObject({
      apiKey: 'suppliers',
      searchParam: 'suppliers_search',
      pageParam: 'suppliers_page',
      queryParamKey: 'supplier',
    });
  });
});
