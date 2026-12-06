import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, DROPDOWN_REGISTRY } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { SERIAL_CONFIG } from '../config/module.config';
import {
  serialCreateSchema,
  serialEditSchema,
  normalizeSerialPayload,
} from '../config/form.config';
import { serialApi, SERIAL_BASE_PATH, SERIAL_UTILS_URL } from '../utils/serialApi';

describe('Serial Module (PR 3A)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(SERIAL_CONFIG);

  testCrudApi(serialApi, {
    basePath: SERIAL_BASE_PATH,
    utilsBasePath: SERIAL_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(serialCreateSchema, {
    validPayload: {
      item: '10',
      serial_no: 'SN-0001',
      is_active: true,
    },
    invalidCases: [
      {
        description: 'missing item',
        payload: { item: '', serial_no: 'SN-0001', is_active: true },
        expectedPath: 'item',
      },
      {
        description: 'blank serial number',
        payload: { item: '10', serial_no: '  ', is_active: true },
        expectedPath: 'serial_no',
      },
    ],
  });

  it('calls ERP history endpoints and normalizes create/edit serial payloads', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});

    await serialApi.getHistory(8);
    expect(getSpy).toHaveBeenCalledWith(`${SERIAL_BASE_PATH}/8/get-history/`);

    await serialApi.getModelHistory({ company_id: '1' });
    expect(getSpy).toHaveBeenCalledWith(`${SERIAL_BASE_PATH}/get-model-history/`, {
      params: { company_id: '1' },
    });

    expect(DROPDOWN_REGISTRY.erp_inv_serial_status.responseKey).toBe('status');

    expect(
      normalizeSerialPayload({ item: '10', serial_no: ' SN-01 ', is_active: true })
    ).toEqual({
      item: 10,
      serial_no: 'SN-01',
      is_active: true,
    });

    expect(
      normalizeSerialPayload(
        { serial_no: ' SN-01 ', status: 'RESERVED', is_active: false },
        { isEdit: true }
      )
    ).toEqual({
      serial_no: 'SN-01',
      status: 'RESERVED',
      is_active: false,
    });

    expect(
      serialEditSchema.safeParse({
        serial_no: 'SN-01',
        status: 'AVAILABLE',
        is_active: true,
      }).success
    ).toBe(true);
  });
});
