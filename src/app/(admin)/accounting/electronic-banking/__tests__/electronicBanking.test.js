import { describe, it, expect, vi, afterEach } from 'vitest';
import { DROPDOWN_REGISTRY, erpHttp } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { ELECTRONIC_BANKING_CONFIG, EFT_BASE_PATH } from '../config/module.config';
import { eftGenerateSchema, EFT_GENERATE_FORM_CONFIG } from '../config/form.config';
import { EFT_DETAIL_CONFIG } from '../config/detail.config';
import { eftApi, eftActions } from '../utils/eftApi';

describe('Electronic Banking Module (Phase 1.5 Arch B)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(ELECTRONIC_BANKING_CONFIG);

  testCrudApi(eftApi, {
    basePath: EFT_BASE_PATH,
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'getUtils', 'getHistory', 'getModelHistory'],
  });

  testZodSchema(eftGenerateSchema, {
    validPayload: {
      bank_account: 'ba-1',
      channel: 'BEFTN',
      file_format: 'BEFTN_CSV',
      payments: ['pay-1'],
    },
    invalidCases: [
      {
        description: 'empty payments selection',
        payload: { bank_account: 'ba-1', channel: 'BEFTN', file_format: 'BEFTN_CSV', payments: [] },
        expectedPath: 'payments',
      },
    ],
  });

  it('calls EFT transmit/acknowledge/settle/reject lifecycle endpoints cleanly', async () => {
    expect(DROPDOWN_REGISTRY.erp_acc_eft_channel.isStatic).toBe(true);
    expect(DROPDOWN_REGISTRY.erp_acc_eft_format.isStatic).toBe(true);
    expect(DROPDOWN_REGISTRY.erp_acc_eft_status.isStatic).toBe(true);

    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ ok: true });
    await eftApi.transmit(7);
    expect(postSpy).toHaveBeenCalledWith(`${EFT_BASE_PATH}/7/transmit/`, {});

    await eftApi.acknowledge(7, 'ACK-100');
    expect(postSpy).toHaveBeenCalledWith(`${EFT_BASE_PATH}/7/acknowledge/`, {
      settlement_ref: 'ACK-100',
    });

    await eftApi.settle(7, 'STL-999');
    expect(postSpy).toHaveBeenCalledWith(`${EFT_BASE_PATH}/7/settle/`, {
      settlement_ref: 'STL-999',
    });

    await eftApi.reject(7, 'Invalid routing');
    expect(postSpy).toHaveBeenCalledWith(`${EFT_BASE_PATH}/7/reject/`, {
      reason: 'Invalid routing',
    });

    expect(eftActions({ status: 'GENERATED' }).map((a) => a.key)).toEqual(['transmit', 'reject']);
    expect(eftActions({ status: 'TRANSMITTED' }).map((a) => a.key)).toEqual([
      'acknowledge',
      'settle',
      'reject',
    ]);

    expect(EFT_GENERATE_FORM_CONFIG.modelName).toBe('EFT File');
    expect(EFT_DETAIL_CONFIG.fetchDetail).toBe(true);
    expect(EFT_DETAIL_CONFIG.status({ status: 'SETTLED' })).toBe('SETTLED');
  });
});
