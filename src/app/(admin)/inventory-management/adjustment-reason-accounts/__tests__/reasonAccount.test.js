import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, DROPDOWN_REGISTRY } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { ADJUSTMENT_REASON_ACCOUNTS_CONFIG } from '../config/module.config';
import { reasonAccountSchema, normalizeReasonAccountPayload } from '../config/form.config';
import {
  reasonAccountApi,
  REASON_ACCOUNT_BASE_PATH,
  REASON_ACCOUNT_UTILS_URL,
} from '../utils/reasonAccountApi';

describe('Adjustment Reason Accounts Module (PR 3A)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(ADJUSTMENT_REASON_ACCOUNTS_CONFIG);

  testCrudApi(reasonAccountApi, {
    basePath: REASON_ACCOUNT_BASE_PATH,
    utilsBasePath: REASON_ACCOUNT_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(reasonAccountSchema, {
    validPayload: {
      gl_account_id: '42',
      is_active: true,
    },
    invalidCases: [
      {
        description: 'missing GL account',
        payload: { gl_account_id: '', is_active: true },
        expectedPath: 'gl_account_id',
      },
    ],
  });

  it('normalizes create vs update mapping payloads and matches MetadataBuilder plural accounts_search', async () => {
    const deleteSpy = vi.spyOn(erpHttp, 'delete').mockResolvedValue(null);

    await reasonAccountApi.remove(15);
    expect(deleteSpy).toHaveBeenCalledWith(`${REASON_ACCOUNT_BASE_PATH}/15/delete/`);

    expect(DROPDOWN_REGISTRY.erp_inv_reason_account.searchParam).toBe('accounts_search');
    expect(DROPDOWN_REGISTRY.erp_inv_reason_account.pageParam).toBe('accounts_page');

    expect(
      normalizeReasonAccountPayload(
        { gl_account_id: '42', is_active: true },
        { row: { reason_code: 'DAMAGE' }, companyId: '1' }
      )
    ).toEqual({
      company_id: 1,
      reason_code: 'DAMAGE',
      gl_account_id: 42,
      is_active: true,
    });

    expect(
      normalizeReasonAccountPayload(
        { gl_account_id: '99', is_active: false },
        { row: { id: 15, reason_code: 'DAMAGE' }, companyId: '1' }
      )
    ).toEqual({
      gl_account_id: 99,
      is_active: false,
    });
  });
});
