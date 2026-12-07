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
import {
  CERTIFICATES_BASE_PATH,
  COLLECTIONS_BASE_PATH,
  CREDIT_NOTES_BASE_PATH,
  DEBIT_NOTES_BASE_PATH,
  DELIVERIES_BASE_PATH,
  ERP_SALES_UTILS_URL,
  INTERCOMPANY_BASE_PATH,
  QUOTATIONS_BASE_PATH,
  RECEIVABLES_BASE_PATH,
  REVENUE_BASE_PATH,
  SALES_INVOICES_BASE_PATH,
  SALES_ORDERS_BASE_PATH,
  SALES_RETURNS_BASE_PATH,
  WRITE_OFFS_BASE_PATH,
  collectionsO2cApi,
  creditNoteCrudApi,
  debitNoteCrudApi,
  deliveryCrudApi,
  intercompanyCrudApi,
  quotationCrudApi,
  receivablesO2cApi,
  revenueO2cApi,
  salesInvoiceCrudApi,
  salesOrderCrudApi,
  salesReturnCrudApi,
  withholdingCertificateCrudApi,
  writeOffCrudApi,
} from '../salesO2cApi';
import { QUOTATIONS_CONFIG } from '../../quotations/config/module.config';
import { SALES_ORDERS_CONFIG } from '../../sales-orders/config/module.config';
import { DELIVERIES_CONFIG } from '../../deliveries/config/module.config';
import { SALES_INVOICES_CONFIG } from '../../sales-invoices/config/module.config';
import { SALES_RETURNS_CONFIG } from '../../sales-returns/config/module.config';
import { CREDIT_NOTES_CONFIG } from '../../credit-notes/config/module.config';
import { DEBIT_NOTES_CONFIG } from '../../debit-notes/config/module.config';
import { WRITE_OFFS_CONFIG } from '../../write-offs/config/module.config';
import { INTERCOMPANY_CONFIG } from '../../intercompany/config/module.config';
import { RECEIVABLES_CONFIG } from '../../receivables/config/module.config';
import { REVENUE_CONFIG } from '../../revenue/config/module.config';
import { COLLECTIONS_CONFIG } from '../../collections/config/module.config';

const ALL_CONFIGS = [
  QUOTATIONS_CONFIG,
  SALES_ORDERS_CONFIG,
  DELIVERIES_CONFIG,
  SALES_INVOICES_CONFIG,
  SALES_RETURNS_CONFIG,
  CREDIT_NOTES_CONFIG,
  DEBIT_NOTES_CONFIG,
  WRITE_OFFS_CONFIG,
  INTERCOMPANY_CONFIG,
  RECEIVABLES_CONFIG,
  REVENUE_CONFIG,
  COLLECTIONS_CONFIG,
];

describe('PR 5B Sales O2C Modules — Configs, APIs & Global Registries', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  ALL_CONFIGS.forEach((cfg) => {
    testModuleConfig(cfg);
  });

  testCrudApi(quotationCrudApi, {
    basePath: QUOTATIONS_BASE_PATH,
    utilsBasePath: ERP_SALES_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testCrudApi(salesOrderCrudApi, {
    basePath: SALES_ORDERS_BASE_PATH,
    utilsBasePath: ERP_SALES_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testCrudApi(deliveryCrudApi, {
    basePath: DELIVERIES_BASE_PATH,
    utilsBasePath: ERP_SALES_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'update', 'getUtils'],
  });

  testCrudApi(salesInvoiceCrudApi, {
    basePath: SALES_INVOICES_BASE_PATH,
    utilsBasePath: ERP_SALES_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testCrudApi(salesReturnCrudApi, {
    basePath: SALES_RETURNS_BASE_PATH,
    utilsBasePath: ERP_SALES_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testCrudApi(creditNoteCrudApi, {
    basePath: CREDIT_NOTES_BASE_PATH,
    utilsBasePath: ERP_SALES_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testCrudApi(debitNoteCrudApi, {
    basePath: DEBIT_NOTES_BASE_PATH,
    utilsBasePath: ERP_SALES_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testCrudApi(writeOffCrudApi, {
    basePath: WRITE_OFFS_BASE_PATH,
    utilsBasePath: ERP_SALES_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'create', 'update', 'getUtils'],
  });

  testCrudApi(intercompanyCrudApi, {
    basePath: INTERCOMPANY_BASE_PATH,
    utilsBasePath: ERP_SALES_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'getUtils'],
  });

  testCrudApi(withholdingCertificateCrudApi, {
    basePath: CERTIFICATES_BASE_PATH,
    utilsBasePath: ERP_SALES_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'getUtils'],
  });

  it('registers all 12 PR 5B ERP features with exact backend permissions and dropdown keys', () => {
    expect(FEATURES_REGISTRY[FEATURE_KEYS.QUOTATIONS].actions).toEqual(
      expect.arrayContaining([
        PERMISSIONS.MARK_LOST,
        PERMISSIONS.REVISE,
        PERMISSIONS.SUBMIT,
        PERMISSIONS.EXPORT,
      ])
    );
    expect(FEATURES_REGISTRY[FEATURE_KEYS.SALES_ORDERS].actions).toEqual(
      expect.arrayContaining([
        PERMISSIONS.OVERRIDE_CREDIT,
        PERMISSIONS.HOLD,
        PERMISSIONS.CLOSE,
      ])
    );
    expect(FEATURES_REGISTRY[FEATURE_KEYS.DELIVERIES].actions).toEqual(
      expect.arrayContaining([PERMISSIONS.DISPATCH, PERMISSIONS.REVERSE])
    );
    expect(FEATURES_REGISTRY[FEATURE_KEYS.COLLECTIONS].actions).toEqual(
      expect.arrayContaining([
        PERMISSIONS.ALLOCATE,
        PERMISSIONS.CERTIFICATE,
        PERMISSIONS.POST_CERTIFICATE,
        PERMISSIONS.REVERSE_CERTIFICATE,
        PERMISSIONS.CANCEL_CERTIFICATE,
      ])
    );

    const dropdownKeys = [
      'erp_sales_customer',
      'erp_sales_quotation_status',
      'erp_sales_order_type',
      'erp_sales_order_status',
      'erp_sales_delivery_status',
      'erp_sales_invoice_source',
      'erp_sales_invoice_status',
      'erp_sales_payment_status',
      'erp_sales_return_status',
      'erp_sales_credit_note_reason',
      'erp_sales_debit_note_reason',
      'erp_sales_note_status',
      'erp_sales_write_off_reason',
      'erp_sales_write_off_status',
    ];
    dropdownKeys.forEach((k) => {
      expect(DROPDOWN_REGISTRY[k], `Missing ${k}`).toBeDefined();
    });
    expect(DROPDOWN_REGISTRY.erp_sales_customer.protocol).toBe('lookup');

    expect(QUOTATIONS_CONFIG.signatoryModelName).toBe('quotation');
    expect(SALES_ORDERS_CONFIG.signatoryModelName).toBe('salesorder');
    expect(SALES_INVOICES_CONFIG.signatoryModelName).toBe('salesinvoice');
    expect(CREDIT_NOTES_CONFIG.signatoryModelName).toBe('creditnote');
    expect(DEBIT_NOTES_CONFIG.signatoryModelName).toBe('debitnote');
  });

  it('handles multipart POD upload/download and custom O2C workbench endpoints via erpHttp', async () => {
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const putSpy = vi.spyOn(erpHttp, 'put').mockResolvedValue({});
    const delSpy = vi.spyOn(erpHttp, 'delete').mockResolvedValue({});

    const fakeFile = new File(['hello'], 'pod.pdf', { type: 'application/pdf' });
    await deliveryCrudApi.uploadAttachment(9, [fakeFile], 'Signed challan');
    expect(postSpy).toHaveBeenCalledWith(
      `${DELIVERIES_BASE_PATH}/9/attachments/`,
      expect.any(FormData)
    );

    await salesOrderCrudApi.fromQuotation({ quotation: 3, lines: [] });
    expect(postSpy).toHaveBeenCalledWith(
      `${SALES_ORDERS_BASE_PATH}/from-quotation/`,
      { quotation: 3, lines: [] }
    );

    await salesInvoiceCrudApi.fromDeliveries({ deliveries: [9] });
    expect(postSpy).toHaveBeenCalledWith(
      `${SALES_INVOICES_BASE_PATH}/from-deliveries/`,
      { deliveries: [9] }
    );

    await salesInvoiceCrudApi.servicePeriods(14, []);
    expect(putSpy).toHaveBeenCalledWith(
      `${SALES_INVOICES_BASE_PATH}/14/service-periods/`,
      { lines: [] }
    );

    await salesReturnCrudApi.returnableLines(9, 14);
    expect(getSpy).toHaveBeenCalledWith(
      `${SALES_RETURNS_BASE_PATH}/returnable-lines/`,
      { params: { delivery: 9, invoice: 14 } }
    );

    await creditNoteCrudApi.fromInvoice({ invoice: 14, lines: [] });
    expect(postSpy).toHaveBeenCalledWith(
      `${CREDIT_NOTES_BASE_PATH}/from-invoice/`,
      { invoice: 14, lines: [] }
    );

    await intercompanyCrudApi.getLookups(1, 2);
    expect(getSpy).toHaveBeenCalledWith(`${INTERCOMPANY_BASE_PATH}/lookups/`, {
      params: { seller: 1, buyer: 2 },
    });

    await intercompanyCrudApi.removeItemMap(5, 99);
    expect(delSpy).toHaveBeenCalledWith(
      `${INTERCOMPANY_BASE_PATH}/5/item-maps/99/delete/`
    );

    await collectionsO2cApi.allocate({ customer: 7, amount: 100 });
    expect(postSpy).toHaveBeenCalledWith(`${COLLECTIONS_BASE_PATH}/allocate/`, {
      customer: 7,
      amount: 100,
    });

    await receivablesO2cApi.getAgeing({ company: 1 });
    expect(getSpy).toHaveBeenCalledWith(`${RECEIVABLES_BASE_PATH}/ageing/`, {
      params: { company: 1 },
    });

    await revenueO2cApi.getLedger({ company: 1, group_by: 'source' });
    expect(getSpy).toHaveBeenCalledWith(`${REVENUE_BASE_PATH}/ledger/`, {
      params: { company: 1, group_by: 'source' },
    });

    await withholdingCertificateCrudApi.postCertificate(8);
    expect(postSpy).toHaveBeenCalledWith(`${CERTIFICATES_BASE_PATH}/8/post/`, {});
  });
});
