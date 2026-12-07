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
import { VOUCHER_MANAGEMENT_CONFIG } from '../../voucher-management/config/module.config';
import { PAYMENT_MANAGEMENT_CONFIG } from '../../payment-management/config/module.config';
import { RECEIPT_MANAGEMENT_CONFIG } from '../../receipt-management/config/module.config';
import {
  voucherApi,
  voucherCrudApi,
  voucherLineApi,
  voucherUtilsApi,
} from '../../voucher-management/utils/voucherApi';
import { voucherAttachmentApi } from '../../voucher-management/utils/voucherAttachmentApi';
import {
  paymentApi,
  paymentCrudApi,
} from '../../payment-management/utils/paymentApi';
import { allowedActions as paymentAllowedActions } from '../../payment-management/utils/helper';
import {
  receiptApi,
  receiptCrudApi,
} from '../../receipt-management/utils/receiptApi';
import { allowedActions as receiptAllowedActions } from '../../receipt-management/utils/helper';

const ALL_PR6C_CONFIGS = [
  VOUCHER_MANAGEMENT_CONFIG,
  PAYMENT_MANAGEMENT_CONFIG,
  RECEIPT_MANAGEMENT_CONFIG,
];

const PR6C_STATIC_DROPDOWNS = [
  'erp_acc_voucher_status',
  'erp_acc_voucher_origin',
  'erp_acc_payment_status',
  'erp_acc_payment_type',
  'erp_acc_payment_method',
  'erp_acc_receipt_status',
  'erp_acc_receipt_type',
  'erp_acc_receipt_method',
];

describe('PR 6C Financial Transactions — Configs, APIs & Global Registries', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  ALL_PR6C_CONFIGS.forEach((cfg) => {
    testModuleConfig(cfg);
  });

  it('registers PR 6C idParams, PERMISSIONS tokens, 3 ERP features, and 9 erp_acc dropdowns', () => {
    expect(VOUCHER_MANAGEMENT_CONFIG.idParam).toBe('entryId');
    expect(PAYMENT_MANAGEMENT_CONFIG.idParam).toBe('paymentId');
    expect(RECEIPT_MANAGEMENT_CONFIG.idParam).toBe('receiptId');

    expect(PERMISSIONS.OVERRIDE).toBe('override');
    expect(PERMISSIONS.ALLOCATE).toBe('allocate');
    expect(PERMISSIONS.RELEASE).toBe('release');
    expect(PERMISSIONS.RESUBMIT).toBe('resubmit');
    expect(PERMISSIONS.REVERSE).toBe('reverse');
    expect(PERMISSIONS.BULK_UPLOAD).toBe('bulk_upload');
    expect(PERMISSIONS.EXCEL_EXPORT).toBe('excel_export');

    [
      FEATURE_KEYS.VOUCHER_MANAGEMENT,
      FEATURE_KEYS.PAYMENT_MANAGEMENT,
      FEATURE_KEYS.RECEIPT_MANAGEMENT,
    ].forEach((key) => {
      expect(FEATURES_REGISTRY[key], `Missing FEATURES_REGISTRY[${key}]`).toBeDefined();
      expect(FEATURES_REGISTRY[key].isHrm).toBe(false);
    });

    expect(FEATURES_REGISTRY[FEATURE_KEYS.PAYMENT_MANAGEMENT].actions).toContain('release');
    expect(FEATURES_REGISTRY[FEATURE_KEYS.RECEIPT_MANAGEMENT].actions).toContain('allocate');
    expect(FEATURES_REGISTRY[FEATURE_KEYS.VOUCHER_MANAGEMENT].actions).toContain('bulk_upload');

    PR6C_STATIC_DROPDOWNS.forEach((ddKey) => {
      expect(DROPDOWN_REGISTRY[ddKey], `Missing dropdown ${ddKey}`).toBeDefined();
      expect(DROPDOWN_REGISTRY[ddKey].options.length).toBeGreaterThanOrEqual(2);
    });

    expect(DROPDOWN_REGISTRY.erp_acc_voucher_journal).toBeDefined();
    expect(DROPDOWN_REGISTRY.erp_acc_voucher_journal.apiKey).toBe('company_journals');
    expect(DROPDOWN_REGISTRY.erp_acc_voucher_journal.queryParamKey).toBe('journal_id');
    expect(DROPDOWN_REGISTRY.erp_acc_voucher_journal.requiresCompany).toBe(true);
  });

  testCrudApi(voucherCrudApi, {
    basePath: '/api/accounting/journal-entry',
    utilsBasePath: '/api/accounting/accounting-utils/journal-entries/utils/',
    client: erpHttp,
    updateMethod: 'patch',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testCrudApi(paymentCrudApi, {
    basePath: '/api/accounting/payment',
    client: erpHttp,
    methods: ['get', 'getById', 'create'],
  });

  testCrudApi(receiptCrudApi, {
    basePath: '/api/accounting/receipt',
    client: erpHttp,
    methods: ['get', 'getById', 'create'],
  });

  describe('PR 6C Hub-Specific API & Lifecycle Contracts', () => {
    it('fixes MetadataBuilder flags and unwraps paged blocks on voucherUtilsApi and voucherLineApi', async () => {
      const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({
        companies: [[{ id: 'co-1', company_name: 'TCL' }]],
        company_journals: { count: 1, results: [{ id: 'j-1', code: 'JV', name: 'Journal' }] },
        company_currency: { count: 1, results: [{ id: 'c-1', code: 'BDT' }] },
        company_fiscal_period: { count: 1, results: [{ '2026': [{ id: 'p-1', name: 'Dec 2026' }] }] },
        accounting_condigurations: { coa_type: 'Single COA', entity_types: [] },
        accounts: { count: 1, results: [{ id: 'a-1', name: 'Cash' }] },
        cost_centers: { count: 1, results: [{ id: 'cc-1', cost_center_name: 'HQ' }] },
      });

      const staticRes = await voucherUtilsApi.getJournalUtils();
      expect(getSpy).toHaveBeenCalledWith('/api/accounting/accounting-utils/journal-entries/utils/', {
        params: { static: 'true' },
      });
      expect(staticRes.companies).toEqual([{ id: 'co-1', company_name: 'TCL' }]);

      const compRes = await voucherUtilsApi.getCompanyCurrencies('co-1');
      expect(getSpy).toHaveBeenCalledWith('/api/accounting/accounting-utils/journal-entries/utils/', {
        params: {
          static: 'true',
          company_id: 'co-1',
          company_journals: 'true',
          company_fiscal_period: 'true',
          company_currency: 'true',
          accounting_condigurations: 'true',
        },
      });
      expect(compRes.company_journals).toEqual([{ id: 'j-1', code: 'JV', name: 'Journal' }]);
      expect(compRes.company_currency).toEqual([{ id: 'c-1', code: 'BDT' }]);
      expect(compRes.company_fiscal_period).toHaveLength(1);
      expect(compRes.accounting_condigurations.coa_type).toBe('Single COA');

      const lineRes = await voucherLineApi.getUtils('co-1', {
        account_search: 'Cash',
        coa_entity_id: 'ent-1',
      });
      expect(getSpy).toHaveBeenCalledWith('/api/accounting/accounting-utils/journal-lines/utils/', {
        params: {
          company_id: 'co-1',
          accounts: 'true',
          account_search: 'Cash',
          coa_entity_id: 'ent-1',
        },
      });
      expect(lineRes.accounts).toEqual([{ id: 'a-1', name: 'Cash' }]);
    });

    it('routes voucher verbs, line bulk upload/template, and attachments via erpHttp', async () => {
      const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ ok: true });
      const patchSpy = vi.spyOn(erpHttp, 'patch').mockResolvedValue({ ok: true });
      const blobSpy = vi.spyOn(erpHttp, 'blob').mockResolvedValue(new Blob(['xlsx']));
      const delSpy = vi.spyOn(erpHttp, 'delete').mockResolvedValue(null);

      await voucherApi.submitJournal('je-1');
      expect(postSpy).toHaveBeenCalledWith('/api/accounting/journal-entry/je-1/submit-journal-entry/', {});

      await voucherApi.revise('je-1', { header: {}, lines: [], reason: 'Fix CC' });
      expect(postSpy).toHaveBeenCalledWith('/api/accounting/journal-entry/je-1/revise/', {
        header: {},
        lines: [],
        reason: 'Fix CC',
      });

      await voucherApi.reverse('je-1', { reversal_date: '2026-12-07', reason: 'Duplicate' });
      expect(patchSpy).toHaveBeenCalledWith('/api/accounting/journal-entry/je-1/reverse-journal-entry/', {
        reversal_date: '2026-12-07',
        reason: 'Duplicate',
      });

      await voucherApi.archive('je-1', { reason: 'Unused' });
      expect(patchSpy).toHaveBeenCalledWith('/api/accounting/journal-entry/je-1/archive-journal-entry/', {
        reason: 'Unused',
      });

      await voucherLineApi.downloadTemplate('je-1');
      expect(blobSpy).toHaveBeenCalledWith(
        '/api/accounting/journal-entry/download-journal-line-template/',
        { params: { journal_entry_id: 'je-1' } }
      );

      const fd = new FormData();
      fd.append('journal_entry_id', 'je-1');
      await voucherLineApi.bulkUpload(fd);
      expect(postSpy).toHaveBeenCalledWith('/api/accounting/journal-entry/bulk-upload-journal-line/', fd);

      await voucherAttachmentApi.approve('att-1', 'Looks good');
      expect(postSpy).toHaveBeenCalledWith('/api/accounting/voucher-attachments/att-1/approve/', {
        note: 'Looks good',
      });

      await voucherAttachmentApi.remove('att-1');
      expect(delSpy).toHaveBeenCalledWith('/api/accounting/voucher-attachments/att-1/delete-attachment/');
    });

    it('wires payment lookups, FIFO allocation preview, lifecycle verbs, and allowedActions', async () => {
      const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({ results: [] });
      const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ ok: true });

      await paymentApi.lookups.suppliers('co-1', 'Apex');
      expect(getSpy).toHaveBeenCalledWith('/api/accounting/payment/lookups/suppliers/', {
        params: { company_id: 'co-1', search: 'Apex' },
      });

      await paymentApi.lookups.chequeBooks('co-1', 'ba-1');
      expect(getSpy).toHaveBeenCalledWith('/api/accounting/payment/lookups/cheque-books/', {
        params: { company_id: 'co-1', bank_account: 'ba-1' },
      });

      await paymentApi.settlement.preview({
        company: 'co-1',
        supplier: 'sup-1',
        amount: '5000',
        skipBills: ['vb-1'],
        pinned: { 'vb-2': '2000' },
      });
      expect(postSpy).toHaveBeenCalledWith('/api/accounting/payment/allocation-preview/', {
        company: 'co-1',
        supplier: 'sup-1',
        amount: '5000',
        skip_bills: ['vb-1'],
        pinned: { 'vb-2': '2000' },
        projects: undefined,
        purchase_orders: undefined,
        include_bills: undefined,
        exclude_bills: undefined,
        exclude_payment: undefined,
      });

      await paymentApi.payments.submit('p-1');
      await paymentApi.payments.release('p-1');
      await paymentApi.payments.post('p-1');
      expect(postSpy).toHaveBeenCalledWith('/api/accounting/payment/p-1/submit/', {});
      expect(postSpy).toHaveBeenCalledWith('/api/accounting/payment/p-1/release/', {});
      expect(postSpy).toHaveBeenCalledWith('/api/accounting/payment/p-1/post/', {});

      expect(paymentAllowedActions({ status: 'DRAFT' }).map((a) => a.key)).toEqual([
        'submit',
        'cancel',
      ]);
      expect(paymentAllowedActions({ status: 'APPROVED' }).map((a) => a.key)).toEqual([
        'release',
        'cancel',
      ]);
      expect(paymentAllowedActions({ status: 'RELEASED' }).map((a) => a.key)).toEqual(['post']);
      expect(paymentAllowedActions({ status: 'POSTED' }).map((a) => a.key)).toEqual(['reverse']);
    });

    it('wires receipt lookups (?static=true), AR allocation, and maker-checker allowedActions', async () => {
      const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({
        companies: [[{ id: 'co-1', company_name: 'TCL' }]],
      });
      const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ ok: true });

      const compRes = await receiptApi.lookups.companies();
      expect(getSpy).toHaveBeenCalledWith('/api/accounting/accounting-utils/journal-entries/utils/', {
        params: { static: 'true' },
      });
      expect(compRes.companies).toEqual([{ id: 'co-1', company_name: 'TCL' }]);

      const [payUtils, rcptUtils] = await Promise.all([
        paymentCrudApi.getUtils({ static: 'true' }),
        receiptCrudApi.getUtils({ static: 'true' }),
      ]);
      expect(payUtils.companies).toEqual([{ id: 'co-1', company_name: 'TCL' }]);
      expect(rcptUtils.companies).toEqual([{ id: 'co-1', company_name: 'TCL' }]);

      await receiptApi.receipts.allocate('rcpt-1', {
        reference: 'IPC-009',
        allocated_amount: 1200,
      });
      expect(postSpy).toHaveBeenCalledWith('/api/accounting/receipt/rcpt-1/allocate/', {
        reference: 'IPC-009',
        allocated_amount: 1200,
      });

      expect(
        receiptAllowedActions({ status: 'SUBMITTED', is_submitter: false }).map((a) => a.key)
      ).toEqual(['approve', 'reject', 'cancel']);
      expect(
        receiptAllowedActions({ status: 'SUBMITTED', is_submitter: true }).map((a) => a.key)
      ).toEqual(['reject', 'cancel']);
      expect(receiptAllowedActions({ status: 'APPROVED' }).map((a) => a.key)).toEqual([
        'post',
        'reject',
        'cancel',
      ]);
    });
  });
});
