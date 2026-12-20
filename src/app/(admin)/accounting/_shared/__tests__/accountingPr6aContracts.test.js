import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  DROPDOWN_REGISTRY,
  FEATURE_KEYS,
  PERMISSIONS,
  erpHttp,
  http,
} from '@/core';
import { FEATURES_REGISTRY } from '@/config/featuresRegistry';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { PAYROLL_ACCOUNTING_CONFIG } from '../../payroll-accounting-config/config/module.config';
import { VOUCHER_TYPE_MANAGEMENT_CONFIG } from '../../voucher-type-management/config/module.config';
import { CASH_MANAGEMENT_CONFIG } from '../../cash-management/config/module.config';
import { ELECTRONIC_BANKING_CONFIG } from '../../electronic-banking/config/module.config';
import { CHART_OF_ACCOUNTS_CONFIG } from '../../chart-of-accounts/config/module.config';
import { payrollAccountingConfigApi } from '../../payroll-accounting-config/utils/payrollAccountingConfigApi';
import {
  hrmComponentCatalogueApi,
  payrollComponentMapApi,
} from '../../payroll-accounting-config/utils/payrollMapApi';
import { voucherTypeApi } from '../../voucher-type-management/utils/voucherTypeApi';
import { cashApi } from '../../cash-management/utils/cashApi';
import { eftActions, eftApi } from '../../electronic-banking/utils/eftApi';
import { accountApi } from '../../chart-of-accounts/utils/accountApi';

const ALL_CONFIGS = [
  PAYROLL_ACCOUNTING_CONFIG,
  VOUCHER_TYPE_MANAGEMENT_CONFIG,
  CASH_MANAGEMENT_CONFIG,
  ELECTRONIC_BANKING_CONFIG,
  CHART_OF_ACCOUNTS_CONFIG,
];

describe('PR 6A Accounting Modules — Configs, APIs & Global Registries', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  ALL_CONFIGS.forEach((cfg) => {
    testModuleConfig(cfg);
  });

  it('registers PR 6A permissions and dropdown keys', () => {
    expect(PERMISSIONS.GENERATE).toBe('generate');
    expect(PERMISSIONS.ACCOUNT_CODE_EDIT).toBe('account-code-edit');

    expect(DROPDOWN_REGISTRY.erp_acc_eft_status.options.map((o) => o.value)).toEqual([
      'GENERATED',
      'TRANSMITTED',
      'ACKED',
      'SETTLED',
      'REJECTED',
    ]);
    expect(DROPDOWN_REGISTRY.erp_acc_eft_channel.options.length).toBeGreaterThanOrEqual(3);
    expect(DROPDOWN_REGISTRY.erp_acc_eft_format.options.length).toBeGreaterThanOrEqual(3);
    expect(DROPDOWN_REGISTRY.erp_acc_coa_type.options.map((o) => o.value)).toEqual([
      'ASSET',
      'LIABILITY',
      'EQUITY',
      'REVENUE',
      'EXPENSE',
    ]);

    expect(FEATURES_REGISTRY[FEATURE_KEYS.PAYROLL_ACCOUNTING].url).toBe(
      '/accounting/payroll-accounting-config'
    );
    expect(FEATURES_REGISTRY[FEATURE_KEYS.ELECTRONIC_BANKING].actions).toContain('generate');
    expect(FEATURES_REGISTRY[FEATURE_KEYS.CASH_MANAGEMENT].actions).toContain('release');
  });

  testCrudApi(voucherTypeApi, {
    basePath: '/api/accounting/journal',
    utilsBasePath: '/api/accounting/accounting-utils/journal/utils/',
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'create', 'update', 'delete', 'getUtils'],
  });

  testCrudApi(cashApi, {
    basePath: '/api/accounting/cash-management',
    client: erpHttp,
    methods: ['get', 'create', 'getUtils'],
  });

  testCrudApi(eftApi, {
    basePath: '/api/accounting/eft',
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'getUtils'],
  });

  testCrudApi(accountApi, {
    basePath: '/api/accounting/account',
    utilsBasePath: '/api/accounting/accounting-utils/account/utils/',
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  describe('Payroll Accounting Bridge & Dual HTTP Clients', () => {
    it('detects { id: "-1" } MetadataBuilder sentinel and unwraps paginated lookups', async () => {
      const spy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({
        accounts: { count: 1, results: [{ id: '-1', name: 'No Accounts' }] },
        journal: { count: 1, results: [{ id: 'j-1', name: 'Payroll' }] },
        bank_accounts: { count: 0, results: [] },
      });

      const res = await payrollAccountingConfigApi.getUtils('co-1');
      expect(spy).toHaveBeenCalledWith('/api/accounting/payroll-accounting-config/utils/', {
        params: {
          accounts: 'true',
          journal: 'true',
          bank_accounts: 'true',
          company_id: 'co-1',
        },
      });
      expect(res.accountsPlaceholder).toBe(true);
      expect(res.accounts).toEqual([]);
      expect(res.journal).toEqual([{ id: 'j-1', name: 'Payroll' }]);
    });

    it('uses erpHttp for component mappings and hrm http for payroll catalogues', async () => {
      const erpPost = vi.spyOn(erpHttp, 'post').mockResolvedValueOnce({ ok: true });
      const hrmGet = vi.spyOn(http, 'get').mockResolvedValue([]);

      await payrollComponentMapApi.bulkSet('co-erp', [{ component_kind: 'ALLOWANCE' }]);
      expect(erpPost).toHaveBeenCalledWith(
        '/api/accounting/payroll-component-map/bulk-set-mappings/',
        { company: 'co-erp', mappings: [{ component_kind: 'ALLOWANCE' }] }
      );

      await hrmComponentCatalogueApi.getAllowanceTypes('co-hrm');
      expect(hrmGet).toHaveBeenCalledWith(
        '/api/service_payroll/allowance-types/fetch-all/',
        { params: { company_id: 'co-hrm', is_active: 'true', page_size: 200 } }
      );

      await hrmComponentCatalogueApi.getDeductionTypes('co-hrm');
      expect(hrmGet).toHaveBeenCalledWith(
        '/api/service_payroll/deduction-types/fetch-all/',
        { params: { company_id: 'co-hrm', is_active: 'true', page_size: 200 } }
      );
    });
  });

  describe('Voucher Type Currencies, Cash Management & EFT Lifecycle', () => {
    it('unwraps paginated company currencies on journal utils', async () => {
      const spy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({
        company_currency: {
          count: 1,
          next: null,
          results: [{ id: 'cur-1', code: 'BDT', name: 'Taka' }],
        },
      });

      const res = await voucherTypeApi.getCompanyCurrencies('co-1', { search: 'BDT' });
      expect(spy).toHaveBeenCalledWith('/api/accounting/accounting-utils/journal/utils/', {
        params: {
          company_currency: 'true',
          company_id: 'co-1',
          _page: 1,
          _search: 'BDT',
        },
      });
      expect(res.results).toHaveLength(1);
    });

    it('calls cash restriction release, bank_accounts lookup, and history endpoints', async () => {
      const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({
        bank_accounts: { results: [{ id: 'ba-1', bank_name: 'DBBL' }] },
      });
      const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ ok: true });

      const banks = await cashApi.getBankAccounts('co-1');
      expect(getSpy).toHaveBeenCalledWith('/api/accounting/cash-management/utils/', {
        params: { bank_accounts: 'true', company_id: 'co-1' },
      });
      expect(banks).toHaveLength(1);

      await cashApi.releaseRestriction('tag-99');
      expect(postSpy).toHaveBeenCalledWith(
        '/api/accounting/cash-management/tag-99/release-restriction/',
        {}
      );

      await cashApi.getHistory('ba-1');
      expect(getSpy).toHaveBeenCalledWith(
        '/api/accounting/cash-management/ba-1/get-cash-history/'
      );
    });

    it('calls EFT transmit, acknowledge, settle, reject, and computes lifecycle actions', async () => {
      const spy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ ok: true });

      await eftApi.transmit('eft-1');
      expect(spy).toHaveBeenCalledWith('/api/accounting/eft/eft-1/transmit/', {});

      await eftApi.acknowledge('eft-1', 'ACK-42');
      expect(spy).toHaveBeenCalledWith('/api/accounting/eft/eft-1/acknowledge/', {
        settlement_ref: 'ACK-42',
      });

      await eftApi.settle('eft-1', 'STL-88');
      expect(spy).toHaveBeenCalledWith('/api/accounting/eft/eft-1/settle/', {
        settlement_ref: 'STL-88',
      });

      await eftApi.reject('eft-1', 'Invalid IBAN');
      expect(spy).toHaveBeenCalledWith('/api/accounting/eft/eft-1/reject/', {
        reason: 'Invalid IBAN',
      });

      expect(eftActions({ status: 'GENERATED' }).map((a) => a.key)).toEqual([
        'transmit',
        'reject',
      ]);
      expect(eftActions({ status: 'TRANSMITTED' }).map((a) => a.key)).toEqual([
        'acknowledge',
        'settle',
        'reject',
      ]);
      expect(eftActions({ status: 'ACKED' }).map((a) => a.key)).toEqual(['settle', 'reject']);
      expect(eftActions({ status: 'SETTLED' })).toEqual([]);
      expect(eftActions({ status: 'REJECTED' })).toEqual([]);
    });

    it('uses company_uuid on account tree endpoints and company_id + accouting_configuration_info on account utils', async () => {
      const spy = vi.spyOn(erpHttp, 'get').mockResolvedValue({ mother_coa: [] });

      await accountApi.getRoots('co-1', { account_type: 'ASSET' });
      expect(spy).toHaveBeenCalledWith('/api/accounting/account/get-accounts/', {
        params: { lazy: 'true', company_uuid: 'co-1', account_type: 'ASSET' },
      });

      await accountApi.getChildren('co-1', 'root-1');
      expect(spy).toHaveBeenCalledWith('/api/accounting/account/get-accounts/', {
        params: { lazy: 'true', parent_id: 'root-1', company_uuid: 'co-1' },
      });

      await accountApi.getUtils('co-1');
      expect(spy).toHaveBeenCalledWith('/api/accounting/accounting-utils/account/utils/', {
        params: {
          static: 'true',
          accouting_configuration_info: 'true',
          account_count_per_company: 'true',
          company_id: 'co-1',
        },
      });
    });
  });
});
