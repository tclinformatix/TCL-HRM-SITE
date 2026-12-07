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
  BANK_ACCOUNTS_CONFIG,
  BANK_MANAGEMENT_CONFIG,
} from '../../bank-management/config/module.config';
import {
  BANK_RECONCILIATION_CONFIG,
  BANK_STATEMENTS_CONFIG,
  RECONCILE_ENTRY_CONFIG,
  RECONCILIATIONS_CONFIG,
} from '../../bank-reconciliation/config/module.config';
import {
  CHEQUE_BOOK_CONFIG,
  CHEQUE_MANAGEMENT_CONFIG,
  DEPOSIT_SLIP_CONFIG,
  PDC_REGISTER_CONFIG,
  PRINT_TEMPLATES_CONFIG,
} from '../../cheque-management/config/module.config';
import {
  bankAccountsCrudApi,
  bankApi,
  banksCrudApi,
} from '../../bank-management/utils/bankApi';
import { reconciliationApi } from '../../bank-reconciliation/utils/reconciliationApi';
import {
  chequeApi,
  chequeBookCrudApi,
  chequeCrudApi,
  depositSlipCrudApi,
} from '../../cheque-management/utils/chequeApi';
import {
  chequePrintApi,
  printTemplateCrudApi,
} from '../../cheque-management/utils/chequePrintApi';
import { allowedActions } from '../../cheque-management/utils/helper';

const ALL_PR6B_CONFIGS = [
  BANK_MANAGEMENT_CONFIG,
  BANK_ACCOUNTS_CONFIG,
  BANK_RECONCILIATION_CONFIG,
  RECONCILE_ENTRY_CONFIG,
  BANK_STATEMENTS_CONFIG,
  RECONCILIATIONS_CONFIG,
  CHEQUE_MANAGEMENT_CONFIG,
  PDC_REGISTER_CONFIG,
  CHEQUE_BOOK_CONFIG,
  DEPOSIT_SLIP_CONFIG,
  PRINT_TEMPLATES_CONFIG,
];

const PR6B_FEATURE_KEYS = [
  FEATURE_KEYS.BANK_MANAGEMENT,
  FEATURE_KEYS.BANK_ACCOUNTS,
  FEATURE_KEYS.BANK_RECONCILIATION,
  FEATURE_KEYS.RECONCILE_ENTRY,
  FEATURE_KEYS.BANK_STATEMENTS,
  FEATURE_KEYS.RECONCILIATIONS,
  FEATURE_KEYS.CHEQUE_MANAGEMENT,
  FEATURE_KEYS.PDC_REGISTER,
  FEATURE_KEYS.CHEQUE_BOOK,
  FEATURE_KEYS.DEPOSIT_SLIP,
  FEATURE_KEYS.PRINT_TEMPLATES,
];

const PR6B_DROPDOWNS = [
  'erp_acc_bank_status',
  'erp_acc_bank_account_status',
  'erp_acc_statement_status',
  'erp_acc_recon_status',
  'erp_acc_statement_format',
  'erp_acc_cheque_book_status',
  'erp_acc_cheque_direction',
  'erp_acc_cheque_status',
];

describe('PR 6B Banking, Reconciliation & Cheque Hubs — Configs, APIs & Registries', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  ALL_PR6B_CONFIGS.forEach((cfg) => {
    testModuleConfig(cfg);
  });

  it('registers PR 6B PERMISSIONS.IMPORT, 11 ERP features, and 8 erp_acc dropdowns', () => {
    expect(PERMISSIONS.IMPORT).toBe('import');
    expect(PERMISSIONS.POST).toBe('post');
    expect(PERMISSIONS.CANCEL).toBe('cancel');

    PR6B_FEATURE_KEYS.forEach((key) => {
      expect(FEATURES_REGISTRY[key], `Missing FEATURES_REGISTRY[${key}]`).toBeDefined();
      expect(FEATURES_REGISTRY[key].isHrm).toBe(false);
    });

    expect(FEATURES_REGISTRY[FEATURE_KEYS.BANK_RECONCILIATION].actions).toContain('import');
    expect(FEATURES_REGISTRY[FEATURE_KEYS.CHEQUE_MANAGEMENT].actions).toContain('post');
    expect(FEATURES_REGISTRY[FEATURE_KEYS.CHEQUE_MANAGEMENT].actions).toContain('cancel');

    PR6B_DROPDOWNS.forEach((ddKey) => {
      expect(DROPDOWN_REGISTRY[ddKey], `Missing dropdown ${ddKey}`).toBeDefined();
      expect(DROPDOWN_REGISTRY[ddKey].options.length).toBeGreaterThanOrEqual(2);
    });
  });

  testCrudApi(banksCrudApi, {
    basePath: '/api/accounting/bank',
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'update', 'getUtils'],
  });

  testCrudApi(bankAccountsCrudApi, {
    basePath: '/api/accounting/bank-account',
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'update', 'getUtils'],
  });

  testCrudApi(chequeBookCrudApi, {
    basePath: '/api/accounting/cheque-book',
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'update', 'getUtils'],
  });

  testCrudApi(chequeCrudApi, {
    basePath: '/api/accounting/cheque',
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'update', 'getUtils'],
  });

  testCrudApi(depositSlipCrudApi, {
    basePath: '/api/accounting/deposit-slip',
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'getUtils'],
  });

  testCrudApi(printTemplateCrudApi, {
    basePath: '/api/accounting/cheque-print-template',
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  describe('PR 6B Hub-Specific Contracts', () => {
    it('unwraps paginated bank account utils and company currencies in bankApi', async () => {
      const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({
        banks: { results: [{ id: 'b-1', name: 'SCB' }] },
        company_currency: { results: [{ id: 'cur-1', code: 'BDT' }] },
      });

      const baUtils = await bankApi.getBankAccountUtils('co-1');
      expect(getSpy).toHaveBeenCalledWith('/api/accounting/bank-account/utils/', {
        params: { static: 'true', banks: 'true', company_id: 'co-1' },
      });
      expect(baUtils.banks).toEqual([{ id: 'b-1', name: 'SCB' }]);

      const currencies = await bankApi.getCompanyCurrencies('co-1');
      expect(getSpy).toHaveBeenCalledWith(
        '/api/accounting/accounting-utils/journal-entries/utils/',
        {
          params: { company_currency: 'true', company_id: 'co-1' },
        }
      );
      expect(currencies.company_currency).toEqual([{ id: 'cur-1', code: 'BDT' }]);
    });

    it('wires bank reconciliation lookups, multipart import, blob export, and manual reconcile endpoints', async () => {
      const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({
        bank_accounts: { results: [{ id: 'ba-1', account_number: '001122' }] },
      });
      const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ ok: true });
      const fakeBlob = new Blob(['xlsx'], { type: 'application/octet-stream' });
      const blobSpy = vi.spyOn(erpHttp, 'blob').mockResolvedValue(fakeBlob);

      vi.stubGlobal('URL', {
        createObjectURL: vi.fn(() => 'blob:mock-dl'),
        revokeObjectURL: vi.fn(),
      });
      const anchorMock = { click: vi.fn(), remove: vi.fn(), href: '', download: '' };
      vi.spyOn(document, 'createElement').mockReturnValue(anchorMock);
      vi.spyOn(document.body, 'appendChild').mockImplementation(() => anchorMock);

      const utilsRes = await reconciliationApi.lookups.utils('co-1');
      expect(getSpy).toHaveBeenCalledWith('/api/accounting/reconciliation/utils/', {
        params: { static: 'true', bank_accounts: 'true', company_id: 'co-1' },
      });
      expect(utilsRes.bank_accounts).toHaveLength(1);

      const fakeFile = new File(['date,amount\n2026-01-01,100'], 'stmt.csv', {
        type: 'text/csv',
      });
      await reconciliationApi.statements.import(
        { bank_account: 'ba-1', statement_date: '2026-01-31' },
        fakeFile
      );
      expect(postSpy).toHaveBeenCalledWith(
        '/api/accounting/reconciliation/import-statement/',
        expect.any(FormData)
      );

      const exported = await reconciliationApi.statements.export('stmt-9', 'xlsx');
      expect(blobSpy).toHaveBeenCalledWith(
        '/api/accounting/reconciliation/stmt-9/export-statement/',
        { params: { format: 'xlsx' } }
      );
      expect(exported).toBe(fakeBlob);
      expect(anchorMock.click).toHaveBeenCalledTimes(1);

      await reconciliationApi.manual.reconcile('ba-1', [{ journal_line: 'jl-1' }]);
      expect(postSpy).toHaveBeenCalledWith('/api/accounting/reconciliation/reconcile-vouchers/', {
        bank_account: 'ba-1',
        items: [{ journal_line: 'jl-1' }],
      });

      await reconciliationApi.manual.unreconcile('ba-1', ['jl-1']);
      expect(postSpy).toHaveBeenCalledWith('/api/accounting/reconciliation/unreconcile-vouchers/', {
        bank_account: 'ba-1',
        journal_lines: ['jl-1'],
      });
    });

    it('passes dependent MetadataBuilder params to chequeApi.lookups.chequeUtils and uses POST blob for cheque reprint', async () => {
      const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
      const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ ok: true });
      const pdfBlob = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
      const blobSpy = vi.spyOn(erpHttp, 'blob').mockResolvedValue(pdfBlob);

      await chequeApi.lookups.chequeUtils({
        company_id: 'co-1',
        create: true,
        bank_account_pk: 'ba-5',
        cheque_book_id: 'cb-2',
        cheque_books: 'true',
        cheque_leafs: 'true',
      });
      expect(getSpy).toHaveBeenCalledWith('/api/accounting/cheque/utils/', {
        params: {
          company_id: 'co-1',
          create: true,
          bank_account_pk: 'ba-5',
          cheque_book_id: 'cb-2',
          cheque_books: 'true',
          cheque_leafs: 'true',
        },
      });

      await chequeApi.cheques.postDuePdc('chq-1');
      expect(postSpy).toHaveBeenCalledWith('/api/accounting/cheque/chq-1/post-due-pdc/', {});

      await chequeApi.cheques.receivePost('chq-2');
      expect(postSpy).toHaveBeenCalledWith('/api/accounting/cheque/chq-2/receive-post/', {});

      await chequePrintApi.cheque.reprint('chq-1', {
        reason: 'Paper jam',
        template: 'tpl-7',
      });
      expect(blobSpy).toHaveBeenCalledWith('/api/accounting/cheque/chq-1/reprint/', {
        method: 'POST',
        body: { reason: 'Paper jam', template: 'tpl-7' },
      });
    });

    it('computes accurate cheque lifecycle transitions via allowedActions', () => {
      expect(
        allowedActions({ direction: 'ISSUED', status: 'DRAFT', is_post_dated: false }).map(
          (a) => a.key
        )
      ).toEqual(['issue', 'cancel']);

      expect(
        allowedActions({ direction: 'ISSUED', status: 'ISSUED', is_post_dated: true }).map(
          (a) => a.key
        )
      ).toEqual(['present', 'stop', 'postDuePdc', 'clear', 'bounce']);

      expect(
        allowedActions({ direction: 'RECEIVED', status: 'RECEIVED' }).map((a) => a.key)
      ).toEqual(['deposit', 'receivePost', 'cancel', 'clear', 'bounce']);

      expect(allowedActions({ direction: 'ISSUED', status: 'CLEARED' })).toEqual([]);
    });
  });
});
