import { describe, it, expect, vi, afterEach } from 'vitest';
import { DROPDOWN_REGISTRY, FEATURE_KEYS, erpHttp, isErpPath } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { TERMS_AND_CONDITIONS_CONFIG } from '../config/module.config';
import { TERMS_DETAIL_CONFIG } from '../config/detail.config';
import {
  TERMS_AND_CONDITIONS_SCHEMA,
  TERMS_FORM_TEST_CASES,
  getTermsFormValues,
  toTermsPayload,
} from '../config/form.config';
import {
  TERMS_AND_CONDITIONS_BASE_PATH,
  fetchAllTermsSuppliers,
  termsAndConditionsApi,
} from '../utils/termsAndConditionsApi';

describe('Terms & Conditions Module (PR 4A)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(TERMS_AND_CONDITIONS_CONFIG);

  testCrudApi(termsAndConditionsApi, {
    basePath: TERMS_AND_CONDITIONS_BASE_PATH,
    client: erpHttp,
    updateMethod: 'patch',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(TERMS_AND_CONDITIONS_SCHEMA, {
    validPayload: TERMS_FORM_TEST_CASES.validPayload,
    invalidCases: [
      {
        description: 'missing title',
        payload: TERMS_FORM_TEST_CASES.invalidCases[0].data,
        expectedPath: 'title',
      },
      {
        description: 'empty HTML terms_and_conditions body',
        payload: TERMS_FORM_TEST_CASES.invalidCases[1].data,
        expectedPath: 'terms_and_conditions',
      },
    ],
  });

  it('registers ERP metadata, dropdown key, paginated supplier fetching, and payload mappers', async () => {
    expect(isErpPath(TERMS_AND_CONDITIONS_BASE_PATH)).toBe(true);
    expect(TERMS_AND_CONDITIONS_CONFIG.featureKey).toBe(
      FEATURE_KEYS.TERMS_AND_CONDITIONS
    );
    expect(TERMS_AND_CONDITIONS_CONFIG.isHrm).toBe(false);
    expect(TERMS_DETAIL_CONFIG.guideId).toBe('terms-and-conditions/detail');
    expect(DROPDOWN_REGISTRY.erp_proc_tc_supplier).toBeDefined();
    expect(DROPDOWN_REGISTRY.erp_proc_tc_supplier.pageParam).toBe(
      'suppliers_page'
    );

    const getSpy = vi
      .spyOn(erpHttp, 'get')
      .mockResolvedValueOnce({
        suppliers: {
          results: [{ id: 's1', supplier_name: 'Acme' }],
          next: 'page=2',
        },
      })
      .mockResolvedValueOnce({
        suppliers: {
          results: [{ id: 's2', supplier_name: 'Beta' }],
          next: null,
        },
      });

    const suppliers = await fetchAllTermsSuppliers('comp-1');
    expect(suppliers).toHaveLength(2);
    expect(getSpy).toHaveBeenCalledTimes(2);
    expect(getSpy).toHaveBeenNthCalledWith(
      1,
      `${TERMS_AND_CONDITIONS_BASE_PATH}/utility-informations/`,
      expect.objectContaining({
        params: expect.objectContaining({
          suppliers: 'true',
          company_id: 'comp-1',
          suppliers_page: 1,
        }),
      })
    );

    const values = getTermsFormValues({
      title: 'Standard',
      terms_and_conditions: '<p>Net 30</p>',
      for_supplier: [{ id: 12, supplier_name: 'Vendor 12' }],
      is_active: false,
    });
    expect(values.for_supplier).toEqual(['12']);
    expect(values.is_active).toBe(false);

    const payload = toTermsPayload(values, '99');
    expect(payload).toEqual({
      title: 'Standard',
      terms_and_conditions: '<p>Net 30</p>',
      for_supplier: [12],
      is_active: false,
      company: 99,
    });
  });
});
