import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, DROPDOWN_REGISTRY } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { BATCH_CONFIG } from '../config/module.config';
import {
  batchCreateSchema,
  batchEditSchema,
  normalizeBatchPayload,
} from '../config/form.config';
import { batchApi, BATCH_BASE_PATH, BATCH_UTILS_URL } from '../utils/batchApi';

describe('Batch Module (PR 3A)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(BATCH_CONFIG);

  testCrudApi(batchApi, {
    basePath: BATCH_BASE_PATH,
    utilsBasePath: BATCH_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(batchCreateSchema, {
    validPayload: {
      item: '10',
      batch_number: 'BATCH-2026-01',
      manufacture_date: '2026-01-10',
      expiry_date: '2027-01-10',
      is_active: true,
    },
    invalidCases: [
      {
        description: 'missing item',
        payload: { item: '', batch_number: 'BATCH-1', is_active: true },
        expectedPath: 'item',
      },
      {
        description: 'blank batch number',
        payload: { item: '10', batch_number: '  ', is_active: true },
        expectedPath: 'batch_number',
      },
      {
        description: 'expiry earlier than manufacture date',
        payload: {
          item: '10',
          batch_number: 'BATCH-1',
          manufacture_date: '2026-02-01',
          expiry_date: '2026-01-01',
          is_active: true,
        },
        expectedPath: 'expiry_date',
      },
    ],
  });

  it('calls ERP history endpoints and normalizes create/edit batch payloads', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});

    await batchApi.getHistory(3);
    expect(getSpy).toHaveBeenCalledWith(`${BATCH_BASE_PATH}/3/get-history/`);

    await batchApi.getModelHistory({ company_id: '1' });
    expect(getSpy).toHaveBeenCalledWith(`${BATCH_BASE_PATH}/get-model-history/`, {
      params: { company_id: '1' },
    });

    expect(DROPDOWN_REGISTRY.erp_inv_item.searchParam).toBe('item_search');
    expect(DROPDOWN_REGISTRY.erp_inv_item.pageParam).toBe('items_page');

    expect(
      normalizeBatchPayload({
        item: '10',
        batch_number: ' B-001 ',
        manufacture_date: '',
        expiry_date: '2027-06-01',
        is_active: true,
      })
    ).toEqual({
      item: 10,
      batch_number: 'B-001',
      manufacture_date: null,
      expiry_date: '2027-06-01',
      is_active: true,
    });

    expect(
      normalizeBatchPayload(
        { manufacture_date: '2026-01-05', expiry_date: '', is_active: false },
        { isEdit: true }
      )
    ).toEqual({
      manufacture_date: '2026-01-05',
      expiry_date: null,
      is_active: false,
    });

    expect(batchEditSchema.safeParse({ is_active: true }).success).toBe(true);
  });
});
