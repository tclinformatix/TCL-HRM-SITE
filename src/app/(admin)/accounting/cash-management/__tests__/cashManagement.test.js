import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { CASH_MANAGEMENT_CONFIG, CASH_MANAGEMENT_BASE_PATH } from '../config/module.config';
import { restrictCashSchema, CASH_FORM_CONFIG } from '../config/form.config';
import { CASH_DETAIL_CONFIG } from '../config/detail.config';
import { cashApi } from '../utils/cashApi';

describe('Cash Management Module (Phase 1.5 Arch B)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(CASH_MANAGEMENT_CONFIG);

  testCrudApi(cashApi, {
    basePath: CASH_MANAGEMENT_BASE_PATH,
    client: erpHttp,
    methods: ['get', 'create', 'getUtils', 'getHistory', 'getModelHistory'],
  });

  testZodSchema(restrictCashSchema, {
    validPayload: { bank_account: 'ba-1', amount: '500', release_date: '', reason: 'Reserve' },
    invalidCases: [
      {
        description: 'missing bank account',
        payload: { bank_account: '', amount: '500' },
        expectedPath: 'bank_account',
      },
      {
        description: 'non-positive amount',
        payload: { bank_account: 'ba-1', amount: 0 },
        expectedPath: 'amount',
      },
    ],
  });

  it('transforms cash restriction payload and exposes bank account lookup + detailConfig', async () => {
    expect(
      CASH_FORM_CONFIG.transformSubmit({
        bank_account: 'ba-1',
        amount: '250.5',
        release_date: '',
        reason: 'Escrow',
      })
    ).toEqual({
      bank_account: 'ba-1',
      amount: 250.5,
      release_date: null,
      reason: 'Escrow',
    });

    const getSpy = vi
      .spyOn(erpHttp, 'get')
      .mockResolvedValueOnce({ bank_accounts: [{ id: 'ba-1', bank_name: 'DBBL' }] });
    const accts = await cashApi.getBankAccounts('c-uuid-1');
    expect(getSpy).toHaveBeenCalledWith(`${CASH_MANAGEMENT_BASE_PATH}/utils/`, {
      params: { bank_accounts: 'true', company_id: 'c-uuid-1' },
    });
    expect(accts).toEqual([{ id: 'ba-1', bank_name: 'DBBL' }]);

    expect(CASH_DETAIL_CONFIG.hasDetailsPage).toBe(false);
    expect(CASH_DETAIL_CONFIG.title({ bank_name: 'DBBL Main' })).toBe('DBBL Main');
  });
});
