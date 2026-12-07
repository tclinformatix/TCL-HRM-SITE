import { describe, it, expect, vi, afterEach } from 'vitest';
import { FEATURE_KEYS, PERMISSIONS, erpHttp } from '@/core';
import { FEATURES_REGISTRY } from '@/config/featuresRegistry';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { CUSTOMER_GROUPS_CONFIG } from '../config/module.config';
import {
  CUSTOMER_GROUP_SCHEMA,
  getCustomerGroupDefaults,
  toCustomerGroupPayload,
} from '../config/form.config';
import {
  CUSTOMER_GROUPS_BASE_PATH,
  CUSTOMERS_BASE_PATH,
  ERP_COMPANY_UTILS_URL,
  customerGroupsCrudApi,
} from '../../customers/utils/customerApi';

const validPayload = {
  code: 'retail',
  name: 'Retail Partners',
  description: 'Tier-1 distributors',
  default_payment_term: '4',
  ar_account: '21',
  default_credit_limit: '250000',
  is_active: true,
};

describe('Customer Groups Module (PR 5A)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(CUSTOMER_GROUPS_CONFIG);

  testCrudApi(customerGroupsCrudApi, {
    basePath: CUSTOMER_GROUPS_BASE_PATH,
    utilsBasePath: ERP_COMPANY_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(CUSTOMER_GROUP_SCHEMA, {
    validPayload,
    invalidCases: [
      {
        description: 'missing code',
        payload: { ...validPayload, code: '   ' },
        expectedPath: 'code',
      },
      {
        description: 'missing name',
        payload: { ...validPayload, name: '' },
        expectedPath: 'name',
      },
      {
        description: 'negative default credit limit',
        payload: { ...validPayload, default_credit_limit: '-50' },
        expectedPath: 'default_credit_limit',
      },
    ],
  });

  it('registers ERP permissions and builds normalized payloads/lookups', async () => {
    const feat = FEATURES_REGISTRY[FEATURE_KEYS.CUSTOMER_GROUPS];
    expect(feat.isHrm).toBe(false);
    expect(feat.actions).toEqual(
      expect.arrayContaining([
        PERMISSIONS.VIEW,
        PERMISSIONS.CREATE,
        PERMISSIONS.UPDATE,
        PERMISSIONS.DELETE,
        PERMISSIONS.AUDIT_VIEW,
        PERMISSIONS.AUDIT_VIEW_MODEL,
      ])
    );

    const parsed = CUSTOMER_GROUP_SCHEMA.parse(validPayload);
    expect(parsed.code).toBe('RETAIL');

    const payload = toCustomerGroupPayload(parsed, 7);
    expect(payload).toMatchObject({
      company: 7,
      code: 'RETAIL',
      name: 'Retail Partners',
      default_payment_term: '4',
      ar_account: '21',
      default_credit_limit: '250000',
      is_active: true,
    });

    expect(getCustomerGroupDefaults().is_active).toBe(true);

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue([]);
    await customerGroupsCrudApi.getDropdown({ company: 7, search: 'ret' });
    expect(getSpy).toHaveBeenCalledWith(
      `${CUSTOMER_GROUPS_BASE_PATH}/dropdown/`,
      { params: { company: 7, search: 'ret' } }
    );

    await customerGroupsCrudApi.getLookups(7);
    expect(getSpy).toHaveBeenCalledWith(`${CUSTOMERS_BASE_PATH}/lookups/`, {
      params: { company: 7 },
    });
  });
});
