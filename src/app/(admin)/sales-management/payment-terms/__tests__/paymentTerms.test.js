import { describe, it, expect, vi, afterEach } from 'vitest';
import { FEATURE_KEYS, PERMISSIONS, erpHttp } from '@/core';
import { FEATURES_REGISTRY } from '@/config/featuresRegistry';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { PAYMENT_TERMS_CONFIG } from '../config/module.config';
import {
  PAYMENT_TERM_SCHEMA,
  getPaymentTermDefaults,
  toPaymentTermPayload,
} from '../config/form.config';
import {
  ERP_COMPANY_UTILS_URL,
  PAYMENT_TERMS_BASE_PATH,
  paymentTermsCrudApi,
} from '../../customers/utils/customerApi';

const validPayload = {
  code: 'net30',
  name: 'Net 30 Days',
  description: '30% advance, 70% after 30 days',
  due_days: '30',
  discount_percent: '2',
  discount_days: '10',
  is_active: true,
  installments: [
    { percent: '30', due_days: '0' },
    { percent: '70', due_days: '30' },
  ],
};

describe('Payment Terms Module (PR 5A)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(PAYMENT_TERMS_CONFIG);

  testCrudApi(paymentTermsCrudApi, {
    basePath: PAYMENT_TERMS_BASE_PATH,
    utilsBasePath: ERP_COMPANY_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(PAYMENT_TERM_SCHEMA, {
    validPayload,
    invalidCases: [
      {
        description: 'missing code',
        payload: { ...validPayload, code: '' },
        expectedPath: 'code',
      },
      {
        description: 'missing name',
        payload: { ...validPayload, name: '   ' },
        expectedPath: 'name',
      },
      {
        description: 'instalments not summing to 100%',
        payload: {
          ...validPayload,
          installments: [
            { percent: '40', due_days: '0' },
            { percent: '50', due_days: '30' },
          ],
        },
        expectedPath: 'installments',
      },
    ],
  });

  it('registers ERP permissions, transforms code uppercase, and exposes schedule endpoint', async () => {
    const feat = FEATURES_REGISTRY[FEATURE_KEYS.PAYMENT_TERMS];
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

    const parsed = PAYMENT_TERM_SCHEMA.parse(validPayload);
    expect(parsed.code).toBe('NET30');

    const payload = toPaymentTermPayload(parsed, 9);
    expect(payload).toMatchObject({
      company: 9,
      code: 'NET30',
      due_days: '30',
      installments: [
        { percent: '30', due_days: '0' },
        { percent: '70', due_days: '30' },
      ],
    });

    expect(getPaymentTermDefaults().installments).toEqual([]);

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    await paymentTermsCrudApi.getSchedule(5, '2026-12-07', 10000);
    expect(getSpy).toHaveBeenCalledWith(
      `${PAYMENT_TERMS_BASE_PATH}/5/schedule/`,
      { params: { date: '2026-12-07', amount: 10000 } }
    );
  });
});
