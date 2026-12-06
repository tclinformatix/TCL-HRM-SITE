import { describe, it, expect, vi, beforeEach } from 'vitest';
import { erpHttp } from '@/core';
import { testModuleConfig, testCrudApi, testZodSchema } from '@/__tests__/testKit';
import {
  SIGNATORY_LAYER_CONFIG,
  SIGNATORY_LAYER_TAB_CONFIG,
} from '../config/module.config';
import {
  createLayerSchema,
  editLayerSchema,
  extractSignatoryIds,
  buildLayerCreatePayload,
  buildLayerUpdatePayload,
} from '../config/form.config';
import {
  signatoryLayerApi,
  SIGNATORY_LAYER_BASE_PATH,
  SIGNATORY_LAYER_UTILS_URL,
} from '../utils/signatoryLayerApi';

testModuleConfig(SIGNATORY_LAYER_CONFIG);

testCrudApi(signatoryLayerApi, {
  basePath: SIGNATORY_LAYER_BASE_PATH,
  utilsBasePath: SIGNATORY_LAYER_UTILS_URL,
  client: erpHttp,
  updateMethod: 'patch',
  methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
});

describe('ERP Signatory Layers — Domain & API Contracts', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('marks both module and tab configs as ERP (isHrm === false)', () => {
    expect(SIGNATORY_LAYER_CONFIG.isHrm).toBe(false);
    expect(SIGNATORY_LAYER_TAB_CONFIG.isHrm).toBe(false);
    expect(SIGNATORY_LAYER_TAB_CONFIG.parentKey).toBe('engine');
    expect(SIGNATORY_LAYER_TAB_CONFIG.requiresParentEdit).toBe(false);
  });

  it('sets sibling _scopeKey on getUtils pointing to signatory-utils/signatory-layer/', () => {
    expect(signatoryLayerApi.getUtils._scopeKey).toContain(SIGNATORY_LAYER_UTILS_URL);
  });

  it('maps parentKey `engine` to `engine_pk` on list GET while sending `engine` on POST', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({ results: [], count: 0 });
    await signatoryLayerApi.get({ engine: 'eng-uuid-1', page: 1, page_size: 20 });
    expect(getSpy).toHaveBeenCalledWith(
      `${SIGNATORY_LAYER_BASE_PATH}/fetch-erp-signatory-layers/`,
      {
        params: expect.objectContaining({
          engine_pk: 'eng-uuid-1',
          page: 1,
          page_size: 20,
        }),
      }
    );

    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValueOnce({ id: 'layer-1' });
    const payload = buildLayerCreatePayload(
      { name: '  Finance Approval ', signatories: ['EMP001', 'EMP002'], can_override: true },
      'eng-uuid-1'
    );
    await signatoryLayerApi.create(payload);
    expect(postSpy).toHaveBeenCalledWith(
      `${SIGNATORY_LAYER_BASE_PATH}/create-erp-signatory-layer/`,
      {
        engine: 'eng-uuid-1',
        name: 'Finance Approval',
        signatories: ['EMP001', 'EMP002'],
        can_override: true,
      }
    );
  });

  it('supports effective layers, addSignatories, and removeSignatories custom endpoints', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce([]);
    await signatoryLayerApi.getEffectiveLayers('eng-1', 'proj-9');
    expect(getSpy).toHaveBeenCalledWith(
      `${SIGNATORY_LAYER_BASE_PATH}/get-effective-layers/`,
      { params: { engine_pk: 'eng-1', project_pk: 'proj-9' } }
    );

    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ ok: true });
    await signatoryLayerApi.addSignatories('layer-1', ['EMP003']);
    expect(postSpy).toHaveBeenCalledWith(
      `${SIGNATORY_LAYER_BASE_PATH}/layer-1/add-signatories/`,
      { signatories: ['EMP003'] }
    );

    await signatoryLayerApi.removeSignatories('layer-1', ['EMP003']);
    expect(postSpy).toHaveBeenCalledWith(
      `${SIGNATORY_LAYER_BASE_PATH}/layer-1/remove-signatories/`,
      { signatories: ['EMP003'] }
    );
  });

  it('extracts employee_id strings from signatory objects and primitives', () => {
    expect(
      extractSignatoryIds([
        { id: 'EMP001', employee_id: 'EMP001', employee_full_name: 'Alice' },
        { id: 'EMP002', employee_full_name: 'Bob' },
        'EMP003',
      ])
    ).toEqual(['EMP001', 'EMP002', 'EMP003']);
    expect(extractSignatoryIds(null)).toEqual([]);
  });

  it('builds clean update payload without immutable engine or layer_number', () => {
    const payload = buildLayerUpdatePayload({
      name: '  Executive Review ',
      signatories: ['EMP009'],
      can_override: false,
    });
    expect(payload).toEqual({
      name: 'Executive Review',
      signatories: ['EMP009'],
      can_override: false,
    });
    expect('engine' in payload).toBe(false);
    expect('layer_number' in payload).toBe(false);
  });
});

describe('Create Layer Schema', () => {
  testZodSchema(createLayerSchema, {
    validPayload: {
      name: 'Layer 1 — Manager Review',
      signatories: ['EMP001'],
      can_override: false,
    },
    invalidCases: [
      {
        description: 'empty layer name',
        payload: { name: '   ', signatories: ['EMP001'] },
        expectedPath: 'name',
      },
      {
        description: 'no signatories selected',
        payload: { name: 'Manager Review', signatories: [] },
        expectedPath: 'signatories',
      },
    ],
  });
});

describe('Edit Layer Schema', () => {
  testZodSchema(editLayerSchema, {
    validPayload: {
      name: 'Director Sign-off',
      signatories: ['EMP001', 'EMP002'],
      can_override: true,
    },
    invalidCases: [
      {
        description: 'missing layer name',
        payload: { name: '', signatories: ['EMP001'] },
        expectedPath: 'name',
      },
      {
        description: 'empty signatories array',
        payload: { name: 'Director Sign-off', signatories: [] },
        expectedPath: 'signatories',
      },
    ],
  });
});
