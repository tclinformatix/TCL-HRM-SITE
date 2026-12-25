import { beforeEach, describe, expect, it, vi } from 'vitest';

const { erpHttpMock } = vi.hoisted(() => ({
  erpHttpMock: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('@/core', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    erpHttp: erpHttpMock,
  };
});

import { FEATURE_KEYS } from '@/core';
import FEATURES_REGISTRY from '@/config/featuresRegistry';
import { ACCOUNTING_CONFIGURATION_CONFIG } from '../config/module.config';
import { STEPS, SETUP_GROUPS, getStepByKey } from '../config/steps';
import {
  accountingConfigApi,
  accountingUtilityApi,
  currencyApi,
  fiscalPeriodApi,
  fiscalYearApi,
  fxRateApi,
} from '../utils/accountingConfigApi';
import { costCenterApi } from '../utils/costCenterApi';
import { subLedgerApi } from '../utils/subLedgerApi';
import { subsidiaryEntityApi } from '../utils/subsidiaryEntityApi';
import { taxCodeApi } from '../utils/taxCodeApi';

import { currencySchema } from '../modals/CurrencyModal';
import { accountingConfigSchema } from '../modals/AccountingConfigModal';
import { fxRateSchema } from '../modals/FxRateModal';
import { fiscalYearSchema } from '../modals/FiscalYearModal';
import { createFiscalPeriodSchema } from '../modals/FiscalPeriodModal';
import { costCenterSchema } from '../steps/cost-center/CostCenterModal';
import { costCenterTypeSchema } from '../steps/cost-center/CostCenterTypeModal';
import { subLedgerPolicySchema } from '../steps/subledger/SubLedgerPolicyModal';
import { subsidiaryEntitySchema } from '../steps/subsidiary/SubsidiaryEntityModal';
import { taxCodeSchema } from '../steps/tax-code/TaxCodeModal';
import { assetGLConfigSchema } from '../steps/module-gl/AssetGLConfigModal';
import AccountingConfigPage from '../page';

describe('Phase 6.2 — Accounting Configuration Mega-Hub (Arch E)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Module Config & Feature Registry', () => {
    it('registers ACCOUNTING_CONFIGURATION, SUBLEDGER_POLICY, and SUBSIDIARY_ENTITY in FEATURES_REGISTRY', () => {
      expect(FEATURE_KEYS.ACCOUNTING_CONFIGURATION).toBe('accounting-configuration');
      expect(FEATURE_KEYS.SUBLEDGER_POLICY).toBe('subledger_policy');
      expect(FEATURE_KEYS.SUBSIDIARY_ENTITY).toBe('subsidiary_entity');

      expect(FEATURES_REGISTRY[FEATURE_KEYS.ACCOUNTING_CONFIGURATION]).toBeDefined();
      expect(FEATURES_REGISTRY[FEATURE_KEYS.SUBLEDGER_POLICY]).toBeDefined();
      expect(FEATURES_REGISTRY[FEATURE_KEYS.SUBSIDIARY_ENTITY]).toBeDefined();
    });

    it('exports a valid ACCOUNTING_CONFIGURATION_CONFIG and AccountingConfigPage component', () => {
      expect(ACCOUNTING_CONFIGURATION_CONFIG.featureKey).toBe(
        FEATURE_KEYS.ACCOUNTING_CONFIGURATION
      );
      expect(ACCOUNTING_CONFIGURATION_CONFIG.basePath).toBe(
        '/accounting/accounting-configuration'
      );
      expect(ACCOUNTING_CONFIGURATION_CONFIG.companyParamKey).toBe('company_id');
      expect(typeof AccountingConfigPage).toBe('function');
    });

    it('preserves all 12 setup steps, deep-link keys, groups, and external step hrefs', () => {
      expect(SETUP_GROUPS).toHaveLength(5);
      expect(STEPS).toHaveLength(12);

      const expectedKeys = [
        'currency',
        'config',
        'fxrate',
        'fiscalyear',
        'fiscalperiod',
        'accounts',
        'journals',
        'cost-centers',
        'subledger-policy',
        'subsidiary-entity',
        'tax-code',
        'module-gl',
      ];
      expect(STEPS.map((s) => s.key)).toEqual(expectedKeys);
      for (const key of expectedKeys) {
        expect(getStepByKey(key)?.key).toBe(key);
      }

      expect(getStepByKey('accounts')).toMatchObject({
        external: true,
        href: '/accounting/chart-of-accounts',
        permissionFeature: FEATURE_KEYS.CHART_OF_ACCOUNTS,
      });
      expect(getStepByKey('journals')).toMatchObject({
        external: true,
        href: '/accounting/voucher-type-management',
        permissionFeature: FEATURE_KEYS.VOUCHER_TYPE_MANAGEMENT,
      });
      expect(getStepByKey('subledger-policy')?.permissionFeature).toBe(
        FEATURE_KEYS.SUBLEDGER_POLICY
      );
      expect(getStepByKey('subsidiary-entity')?.permissionFeature).toBe(
        FEATURE_KEYS.SUBSIDIARY_ENTITY
      );
    });
  });

  describe('Migrated erpHttp APIs', () => {
    it('routes accountingUtilityApi & accountingConfigApi through erpHttp', async () => {
      await accountingUtilityApi.getUtils('co-1');
      expect(erpHttpMock.get).toHaveBeenCalledWith(
        '/api/accounting/accounting-utils/accounting-configuration/utils/',
        { params: { company_id: 'co-1' } }
      );

      await accountingUtilityApi.getUtils({ static: 'true' });
      expect(erpHttpMock.get).toHaveBeenCalledWith(
        '/api/accounting/accounting-utils/accounting-configuration/utils/',
        { params: { static: 'true' } }
      );

      await accountingConfigApi.getConfigs('co-1');
      expect(erpHttpMock.get).toHaveBeenCalledWith('/api/accounting/configuration/get-configs/', {
        params: { company_id: 'co-1' },
      });

      await accountingConfigApi.getHistory();
      expect(erpHttpMock.get).toHaveBeenCalledWith(
        '/api/accounting/configuration/get-company-accounting-configuration-model-history/'
      );

      await accountingConfigApi.getHistory(9);
      expect(erpHttpMock.get).toHaveBeenCalledWith(
        '/api/accounting/configuration/9/get-company-accounting-configuration-history/'
      );

      await accountingConfigApi.createConfig({ coa_type: 'SINGLE' });
      expect(erpHttpMock.post).toHaveBeenCalledWith(
        '/api/accounting/configuration/create-config/',
        { coa_type: 'SINGLE' }
      );

      await accountingConfigApi.updateConfig(9, { sync_depth: 2 });
      expect(erpHttpMock.put).toHaveBeenCalledWith(
        '/api/accounting/configuration/update-config/9/',
        { sync_depth: 2 }
      );

      await accountingConfigApi.deleteConfig(9);
      expect(erpHttpMock.delete).toHaveBeenCalledWith(
        '/api/accounting/configuration/9/delete-config/'
      );
    });

    it('routes currencyApi, fxRateApi, fiscalYearApi, and fiscalPeriodApi through erpHttp', async () => {
      await currencyApi.getAll('co-1', 50, 2);
      expect(erpHttpMock.get).toHaveBeenCalledWith('/api/accounting/currencies/', {
        params: { company_id: 'co-1', page_size: 50, page: 2 },
      });

      await currencyApi.create({ code: 'USD' });
      expect(erpHttpMock.post).toHaveBeenCalledWith('/api/accounting/currencies/create-currency/', {
        code: 'USD',
      });

      await fxRateApi.getAll('co-1', 20, 1);
      expect(erpHttpMock.get).toHaveBeenCalledWith('/api/accounting/fx-rate/get-fxrates/', {
        params: { company_id: 'co-1', page_size: 20, page: 1 },
      });

      await fxRateApi.update(4, { rate: 110.5 });
      expect(erpHttpMock.put).toHaveBeenCalledWith('/api/accounting/fx-rate/update-fxrate/4/', {
        rate: 110.5,
      });

      await fiscalYearApi.getAll('co-1');
      expect(erpHttpMock.get).toHaveBeenCalledWith('/api/accounting/fiscal-year/', {
        params: { company_id: 'co-1', page_size: 20, page: 1 },
      });

      await fiscalPeriodApi.getAll('co-1');
      expect(erpHttpMock.get).toHaveBeenCalledWith('/api/accounting/fiscal-period/', {
        params: { company_id: 'co-1', page_size: 20, page: 1 },
      });

      await fiscalPeriodApi.getModelHistory();
      expect(erpHttpMock.get).toHaveBeenCalledWith(
        '/api/accounting/fiscal-period/get-fiscal-period-model-history/'
      );

      await fiscalPeriodApi.getHistory(7);
      expect(erpHttpMock.get).toHaveBeenCalledWith(
        '/api/accounting/fiscal-period/get-fiscal-period-history/7/'
      );
    });

    it('routes costCenterApi (master + types) through erpHttp with company param', async () => {
      await costCenterApi.getUtils('co-1');
      expect(erpHttpMock.get).toHaveBeenCalledWith(
        '/api/accounting/accounting-utils/accounting-configuration/cost-center/utils/',
        {
          params: {
            company_id: 'co-1',
            locations: 'true',
            projects: 'true',
            employees: 'true',
          },
        }
      );

      await costCenterApi.getAll('co-1', { type: 3, isActive: true, search: 'HQ' });
      expect(erpHttpMock.get).toHaveBeenCalledWith('/api/accounting/cost-center/fetch/', {
        params: { company: 'co-1', cost_center_type: 3, is_active: true, search: 'HQ' },
      });

      await costCenterApi.create({ cost_center_name: 'HQ' }, 'co-1');
      expect(erpHttpMock.post).toHaveBeenCalledWith(
        '/api/accounting/cost-center/create/',
        { cost_center_name: 'HQ' },
        { params: { company: 'co-1' } }
      );

      await costCenterApi.update(5, { short_name: 'HQ' }, 'co-1');
      expect(erpHttpMock.patch).toHaveBeenCalledWith(
        '/api/accounting/cost-center/5/update/',
        { short_name: 'HQ' },
        { params: { company: 'co-1' } }
      );

      await costCenterApi.types.getAll('co-1');
      expect(erpHttpMock.get).toHaveBeenCalledWith('/api/accounting/cost-center-type/fetch/', {
        params: { company: 'co-1' },
      });

      await costCenterApi.types.create({ type_name: 'Project' }, 'co-1');
      expect(erpHttpMock.post).toHaveBeenCalledWith(
        '/api/accounting/cost-center-type/create/',
        { type_name: 'Project' },
        { params: { company: 'co-1' } }
      );
    });

    it('routes subLedgerApi, subsidiaryEntityApi, and taxCodeApi through erpHttp', async () => {
      await subLedgerApi.getAll('co-1', 20, 1);
      expect(erpHttpMock.get).toHaveBeenCalledWith(
        '/api/accounting/subledger-policy/fetch-policies/',
        { params: { company_id: 'co-1', page_size: 20, page: 1 } }
      );

      await subLedgerApi.deactivate(11, 'co-1');
      expect(erpHttpMock.post).toHaveBeenCalledWith(
        '/api/accounting/subledger-policy/11/deactivate-policy/',
        {},
        { params: { company_id: 'co-1' } }
      );

      await subsidiaryEntityApi.getAll('co-1', 20, 1, { entity_type: 'SUPPLIER' });
      expect(erpHttpMock.get).toHaveBeenCalledWith(
        '/api/accounting/subsidiary-entity/fetch-entities/',
        { params: { company_id: 'co-1', page_size: 20, page: 1, entity_type: 'SUPPLIER' } }
      );

      await subsidiaryEntityApi.getEntityTypes();
      expect(erpHttpMock.get).toHaveBeenCalledWith(
        '/api/accounting/subsidiary-entity/entity-types/'
      );

      await taxCodeApi.getAll('co-1', 20, 1);
      expect(erpHttpMock.get).toHaveBeenCalledWith('/api/accounting/tax-codes/fetch/', {
        params: { company_id: 'co-1', page_size: 20, page: 1 },
      });

      await taxCodeApi.delete(8, 'co-1');
      expect(erpHttpMock.delete).toHaveBeenCalledWith('/api/accounting/tax-codes/8/delete/', {
        params: { company_id: 'co-1' },
      });
    });
  });

  describe('Zod Schemas (All 11 Modal Forms)', () => {
    it('validates currencySchema', () => {
      expect(
        currencySchema.safeParse({ code: 'USD', name: 'US Dollar', symbol: '$', precision: 2 })
          .success
      ).toBe(true);
      expect(
        currencySchema.safeParse({ code: 'usd1', name: 'US Dollar', symbol: '$', precision: 2 })
          .success
      ).toBe(false);
      expect(
        currencySchema.safeParse({ code: 'USD', name: 'US Dollar', symbol: '$', precision: 12 })
          .success
      ).toBe(false);
    });

    it('validates accountingConfigSchema including MULTIPLE COA entity requirement', () => {
      const base = {
        coa_type: 'SINGLE',
        coa_entity_type: '',
        sync_depth: 0,
        code_format: 'HIERARCHICAL',
        spacing_strategy: 'INTELLIGENT',
        max_hierarchy_depth: 5,
        allow_transactions_on_header: false,
        enforce_parent_type_match: true,
        fiscal_year_start_month: 7,
        fiscal_year_start_day: 1,
        currency: '1',
        enable_multi_currency: false,
        industry_template: '',
      };
      expect(accountingConfigSchema.safeParse(base).success).toBe(true);
      expect(
        accountingConfigSchema.safeParse({ ...base, coa_type: 'MULTIPLE', coa_entity_type: '' })
          .success
      ).toBe(false);
      expect(
        accountingConfigSchema.safeParse({
          ...base,
          coa_type: 'MULTIPLE',
          coa_entity_type: 'PROJECT',
        }).success
      ).toBe(true);
    });

    it('validates fxRateSchema and blocks self-conversion or non-positive rates', () => {
      expect(
        fxRateSchema.safeParse({ from_currency: '1', to_currency: '2', rate: '119.5' }).success
      ).toBe(true);
      expect(
        fxRateSchema.safeParse({ from_currency: '1', to_currency: '1', rate: 1 }).success
      ).toBe(false);
      expect(
        fxRateSchema.safeParse({ from_currency: '1', to_currency: '2', rate: 0 }).success
      ).toBe(false);
    });

    it('validates fiscalYearSchema date range and active+closed mutual exclusion', () => {
      expect(
        fiscalYearSchema.safeParse({
          company: 'co-1',
          start_date: '2026-07-01',
          end_date: '2027-06-30',
          is_active: true,
          is_closed: false,
        }).success
      ).toBe(true);
      expect(
        fiscalYearSchema.safeParse({
          company: 'co-1',
          start_date: '2026-07-01',
          end_date: '2026-07-10',
          is_active: false,
          is_closed: false,
        }).success
      ).toBe(false);
      expect(
        fiscalYearSchema.safeParse({
          company: 'co-1',
          start_date: '2026-07-01',
          end_date: '2027-06-30',
          is_active: true,
          is_closed: true,
        }).success
      ).toBe(false);
    });

    it('validates createFiscalPeriodSchema against parent fiscal year boundaries', () => {
      const schema = createFiscalPeriodSchema([
        { id: 10, start_date: '2026-07-01', end_date: '2027-06-30' },
      ]);
      expect(
        schema.safeParse({
          fiscal_year: '10',
          name: 'July 2026',
          start_date: '2026-07-01',
          end_date: '2026-07-31',
          status: 'OPEN',
        }).success
      ).toBe(true);
      expect(
        schema.safeParse({
          fiscal_year: '10',
          name: 'Out of Bounds',
          start_date: '2026-06-15',
          end_date: '2026-07-31',
          status: 'OPEN',
        }).success
      ).toBe(false);
    });

    it('validates costCenterSchema and costCenterTypeSchema', () => {
      expect(
        costCenterSchema.safeParse({
          cost_center_name: 'Head Office',
          short_name: 'HO',
          is_active: true,
          is_payroll_default: false,
        }).success
      ).toBe(true);
      expect(costCenterSchema.safeParse({ cost_center_name: '   ' }).success).toBe(false);

      expect(costCenterTypeSchema.safeParse({ type_name: 'Department' }).success).toBe(true);
      expect(costCenterTypeSchema.safeParse({ type_name: '' }).success).toBe(false);
    });

    it('validates subLedgerPolicySchema and requires at least one allowed entity flag', () => {
      expect(
        subLedgerPolicySchema.safeParse({
          account: 101,
          strictness: 'REQUIRED',
          is_active: true,
          allow_supplier: true,
        }).success
      ).toBe(true);
      expect(
        subLedgerPolicySchema.safeParse({
          account: 101,
          strictness: 'REQUIRED',
          is_active: true,
        }).success
      ).toBe(false);
    });

    it('validates subsidiaryEntitySchema, taxCodeSchema, and assetGLConfigSchema', () => {
      expect(
        subsidiaryEntitySchema.safeParse({
          entity_type: 'SUPPLIER',
          code: 'SUP-001',
          display_name: 'ACME Supplies',
          is_active: true,
        }).success
      ).toBe(true);
      expect(
        subsidiaryEntitySchema.safeParse({
          entity_type: 'SUPPLIER',
          code: '',
          display_name: 'ACME Supplies',
        }).success
      ).toBe(false);

      expect(
        taxCodeSchema.safeParse({
          code: 'VAT15',
          name: 'Input VAT 15%',
          tax_type: 'VAT_INPUT',
          rate: 15,
          gl_account: 205,
          is_active: true,
        }).success
      ).toBe(true);
      expect(
        taxCodeSchema.safeParse({
          code: 'VAT15',
          name: 'Input VAT 15%',
          tax_type: 'VAT_INPUT',
          rate: 120,
          gl_account: 205,
        }).success
      ).toBe(false);

      expect(assetGLConfigSchema.safeParse({ asset_account: 301 }).success).toBe(true);
      expect(assetGLConfigSchema.safeParse({ asset_account: '' }).success).toBe(false);
    });
  });
});
