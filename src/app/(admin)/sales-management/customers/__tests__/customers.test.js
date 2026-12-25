import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  DROPDOWN_REGISTRY,
  FEATURE_KEYS,
  PERMISSIONS,
  erpHttp,
} from '@/core';
import { FEATURES_REGISTRY } from '@/config/featuresRegistry';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { CUSTOMERS_CONFIG } from '../config/module.config';
import {
  CREDIT_HOLD_SCHEMA,
  CUSTOMER_SCHEMA,
  getCustomerDefaults,
  toCustomerPayload,
} from '../config/form.config';
import {
  CUSTOMERS_DETAIL_CONFIG,
  buildCustomerSections,
  buildCustomerStats,
} from '../config/detail.config';
import {
  CUSTOMERS_BASE_PATH,
  ERP_COMPANY_UTILS_URL,
  customerBulkApi,
  customersCrudApi,
} from '../utils/customerApi';

const validCustomer = {
  customer_name: 'Delta Builders Ltd.',
  trade_name: 'Delta',
  customer_type: 'COMPANY',
  customer_group: '3',
  contact_no: '+8801700000000',
  email: 'ar@delta.example.com',
  credit_limit: '500000',
  vds_applicable: true,
  ait_applicable: false,
  is_active: true,
  contacts: [{ name: 'A. Karim', phone: '+8801700000001', is_primary: true }],
  addresses: [
    {
      address_type: 'BILLING',
      address_line: 'Plot 12, Gulshan',
      city: 'Dhaka',
      is_default: true,
    },
  ],
};

describe('Customers Module (PR 5A)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(CUSTOMERS_CONFIG);

  testCrudApi(customersCrudApi, {
    basePath: CUSTOMERS_BASE_PATH,
    utilsBasePath: ERP_COMPANY_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(CUSTOMER_SCHEMA, {
    validPayload: validCustomer,
    invalidCases: [
      {
        description: 'missing customer name',
        payload: { ...validCustomer, customer_name: '   ' },
        expectedPath: 'customer_name',
      },
      {
        description: 'negative credit limit',
        payload: { ...validCustomer, credit_limit: '-1' },
        expectedPath: 'credit_limit',
      },
      {
        description: 'intercompany customer without sister company',
        payload: {
          ...validCustomer,
          customer_type: 'INTERCOMPANY',
          intercompany_company: '',
        },
        expectedPath: 'intercompany_company',
      },
      {
        description: 'contact row without name',
        payload: { ...validCustomer, contacts: [{ name: '' }] },
        expectedPath: 'contacts.0.name',
      },
      {
        description: 'address row without address line',
        payload: { ...validCustomer, addresses: [{ address_line: ' ' }] },
        expectedPath: 'addresses.0.address_line',
      },
    ],
  });

  testZodSchema(CREDIT_HOLD_SCHEMA, {
    validPayload: { releasing: false, reason: 'Overdue above 90 days' },
    invalidCases: [
      {
        description: 'putting customer on hold without reason',
        payload: { releasing: false, reason: '  ' },
        expectedPath: 'reason',
      },
    ],
  });

  it('registers ERP permissions, dropdown filters, credit hold, bulk upload, and Customer 360 KPIs', async () => {
    const feat = FEATURES_REGISTRY[FEATURE_KEYS.CUSTOMERS];
    expect(feat.isHrm).toBe(false);
    expect(feat.actions).toEqual(
      expect.arrayContaining([
        PERMISSIONS.VIEW,
        PERMISSIONS.CREATE,
        PERMISSIONS.UPDATE,
        PERMISSIONS.DELETE,
        PERMISSIONS.CREDIT_HOLD,
        'bulk-upload-excel',
        'bulk-upload-csv',
        'bulk-upload-json',
      ])
    );

    expect(DROPDOWN_REGISTRY.erp_sales_customer_type).toBeDefined();
    expect(DROPDOWN_REGISTRY.erp_sales_customer_group.protocol).toBe('lookup');
    expect(DROPDOWN_REGISTRY.erp_sales_credit_hold).toBeDefined();
    expect(DROPDOWN_REGISTRY.erp_sales_is_active).toBeDefined();

    const payload = toCustomerPayload(validCustomer, 4);
    expect(payload).toMatchObject({
      company: 4,
      customer_name: 'Delta Builders Ltd.',
      intercompany_company: null,
      vds_applicable: true,
      ait_applicable: false,
    });
    expect(getCustomerDefaults().addresses).toHaveLength(1);

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});

    await customersCrudApi.creditHold(11, true, 'Over limit');
    expect(postSpy).toHaveBeenCalledWith(
      `${CUSTOMERS_BASE_PATH}/11/credit-hold/`,
      { hold: true, reason: 'Over limit' }
    );

    await customersCrudApi.getOverview(11);
    expect(getSpy).toHaveBeenCalledWith(`${CUSTOMERS_BASE_PATH}/11/overview/`);

    await customersCrudApi.getCredit(11);
    expect(getSpy).toHaveBeenCalledWith(`${CUSTOMERS_BASE_PATH}/11/credit/`);

    expect(customerBulkApi.basePath).toBe('/api/customer-management/customers/bulk');
    expect(typeof customerBulkApi.downloadTemplate).toBe('function');
    expect(typeof customerBulkApi.upload).toBe('function');
    expect(typeof customerBulkApi.history).toBe('function');

    const stats = buildCustomerStats({
      credit: {
        credit_limit: '500000',
        total: '125000',
        available: '375000',
        parts: [{ key: 'ledger', amount: '125000' }],
      },
    })({ credit_limit: '500000', credit_hold: false });
    expect(stats).toHaveLength(4);
    expect(stats[3].value).toContain('375,000.00');
    expect(buildCustomerSections({ credit_hold: true, credit_hold_reason: 'Hold' })).toHaveLength(2);
    expect(CUSTOMERS_DETAIL_CONFIG.guideId).toBe('customers/detail');
  });
});
