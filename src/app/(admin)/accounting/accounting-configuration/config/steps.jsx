/**
 * Central registry for the Accounting Setup Hub.
 *
 * Each step is self-contained and ordered by its dependency in the backend
 * accounting chain. The hub renders the overview from this list and routes to
 * a step's `Component` (in-hub) or `href` (existing standalone module).
 *
 * A step's `getStatus(companyId)` returns { status, summary } where status is
 * one of: configured | incomplete | not-started | optional | pending | error.
 */
import { FEATURE_KEYS } from '@/core';
import {
    currencyApi,
    accountingConfigApi,
    fiscalYearApi,
    fiscalPeriodApi,
    fxRateApi,
} from '../utils/accountingConfigApi';
import { accountApi } from '../../chart-of-accounts/utils/accountApi';
import { voucherTypeApi } from '../../voucher-type-management/utils/voucherTypeApi';
import { taxCodeApi } from '../utils/taxCodeApi';
import { subLedgerApi } from '../utils/subLedgerApi';
import { subsidiaryEntityApi } from '../utils/subsidiaryEntityApi';

// Existing tab components (reused as step bodies)
import AccountingConfigTab from '../components/AccountingConfigTab';
import CurrencyTab from '../components/CurrencyTab';
import FxRateTab from '../components/FxRateTab';
import FiscalYearTab from '../components/FiscalYearTab';
import FiscalPeriodTab from '../components/FiscalPeriodTab';

// New modular step bodies
import TaxCodeStep from '../steps/tax-code/TaxCodeStep';
import SubLedgerPolicyStep from '../steps/subledger/SubLedgerPolicyStep';
import SubsidiaryEntityStep from '../steps/subsidiary/SubsidiaryEntityStep';
import CostCenterStep from '../steps/cost-center/CostCenterStep';
import ModuleGLStep from '../steps/module-gl/ModuleGLStep';
import { treasuryConfigApi } from '../utils/moduleGLApi';
import { procurementAccountingConfigApi } from '../../../procurement-management/procurement-accounting-config/utils/procurementAccountingConfigApi';
import { costCenterApi } from '../utils/costCenterApi';

export { toArray } from '../shared/normalize';
import { toArray } from '../shared/normalize';

export const SETUP_GROUPS = [
    'Foundation',
    'Fiscal Calendar',
    'Accounts & Books',
    'Sub-ledger & Tax',
    'Module GL Wiring',
];

export const STEPS = [
    // ---------- Foundation ----------
    {
        key: 'currency',
        number: 1,
        group: 'Foundation',
        title: 'Currency',
        description: 'Define your functional (base) currency and any foreign currencies.',
        icon: 'solar:dollar-broken',
        permissionFeature: FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
        permissionAction: 'view',
        Component: CurrencyTab,
        getStatus: async (cid, utilData) => {
            if (utilData && utilData.statistics) {
                const count = utilData.statistics.currency_count ?? 0;
                return count > 0
                    ? { status: 'configured', summary: `${count} ${count === 1 ? 'currency' : 'currencies'} defined` }
                    : { status: 'not-started', summary: 'No currency defined yet' };
            }
            const res = await currencyApi.getAll(cid);
            const list = toArray(res?.results ?? res);
            return list.length
                ? { status: 'configured', summary: `${list.length} ${list.length === 1 ? 'currency' : 'currencies'} defined` }
                : { status: 'not-started', summary: 'No currency defined yet' };
        },
    },
    {
        key: 'config',
        number: 2,
        group: 'Foundation',
        title: 'Accounting Configuration',
        description: 'COA structure, code generation, hierarchy depth and fiscal-year start.',
        icon: 'solar:settings-broken',
        permissionFeature: FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
        permissionAction: 'view',
        Component: AccountingConfigTab,
        getStatus: async (cid) => {
            const res = await accountingConfigApi.getConfigs(cid);
            const list = toArray(res?.results ?? res);
            if (!list.length) return { status: 'not-started', summary: 'Not configured' };
            const c = list[0];
            const parts = [c.coa_type, c.code_format].filter(Boolean);
            return { status: 'configured', summary: parts.join(' · ') || 'Configured' };
        },
    },
    {
        key: 'fxrate',
        number: 3,
        group: 'Foundation',
        title: 'FX Rates',
        description: 'Exchange rates for foreign currencies (only when multi-currency is enabled).',
        icon: 'solar:card-transfer-broken',
        optional: true,
        permissionFeature: FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
        permissionAction: 'view',
        Component: FxRateTab,
        getStatus: async (cid, utilData) => {
            if (utilData && utilData.statistics) {
                const count = utilData.statistics.fxrate_count ?? 0;
                return count > 0
                    ? { status: 'configured', summary: `${count} rate(s)` }
                    : { status: 'optional', summary: 'Optional — for multi-currency postings' };
            }
            const res = await fxRateApi.getAll(cid);
            const list = toArray(res?.results ?? res);
            return list.length
                ? { status: 'configured', summary: `${list.length} rate(s)` }
                : { status: 'optional', summary: 'Optional — for multi-currency postings' };
        },
    },

    // ---------- Fiscal Calendar ----------
    {
        key: 'fiscalyear',
        number: 4,
        group: 'Fiscal Calendar',
        title: 'Fiscal Year',
        description: 'Define fiscal years; exactly one must be active for posting.',
        icon: 'solar:calendar-broken',
        permissionFeature: FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
        permissionAction: 'view',
        Component: FiscalYearTab,
        getStatus: async (cid, utilData) => {
            let list = null;
            if (utilData && utilData.fiscal_years) {
                list = toArray(utilData.fiscal_years.results ?? utilData.fiscal_years);
            } else {
                const res = await fiscalYearApi.getAll(cid);
                list = toArray(res?.results ?? res);
            }
            if (!list.length) return { status: 'not-started', summary: 'No fiscal year' };
            const active = list.find((y) => y.is_active);
            return active
                ? { status: 'configured', summary: `${active.name || 'Active year'} · active` }
                : { status: 'incomplete', summary: `${list.length} year(s) · none active` };
        },
    },
    {
        key: 'fiscalperiod',
        number: 5,
        group: 'Fiscal Calendar',
        title: 'Fiscal Periods',
        description: 'Monthly/quarterly periods; only OPEN periods accept postings.',
        icon: 'solar:calendar-date-broken',
        permissionFeature: FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
        permissionAction: 'view',
        Component: FiscalPeriodTab,
        getStatus: async (cid, utilData) => {
            let list = null;
            if (utilData && utilData.fiscal_years) {
                const fyList = toArray(utilData.fiscal_years.results ?? utilData.fiscal_years);
                list = fyList.flatMap((fy) => fy.fiscal_periods || []);
            } else {
                const res = await fiscalPeriodApi.getAll(cid);
                list = toArray(res?.results ?? res);
            }
            if (!list.length) return { status: 'not-started', summary: 'No periods' };
            const open = list.filter((p) => p.status === 'OPEN').length;
            return open > 0
                ? { status: 'configured', summary: `${open}/${list.length} period(s) open` }
                : { status: 'incomplete', summary: `${list.length} period(s) · none open` };
        },
    },

    // ---------- Accounts & Books ----------
    {
        key: 'accounts',
        number: 6,
        group: 'Accounts & Books',
        title: 'Chart of Accounts',
        description: 'Hierarchical GL accounts with auto-generated codes.',
        icon: 'solar:document-text-broken',
        external: true,
        href: '/accounting/chart-of-accounts',
        permissionFeature: FEATURE_KEYS.CHART_OF_ACCOUNTS,
        permissionAction: 'view',
        getStatus: async (cid, utilData) => {
            if (utilData && utilData.statistics) {
                const count = utilData.statistics.account_count ?? 0;
                return count > 0
                    ? { status: 'configured', summary: `${count} account(s)` }
                    : { status: 'not-started', summary: 'No accounts created' };
            }
            const res = await accountApi.getAll(cid);
            // get-accounts (non-lazy) returns { mother_coa: [...], entity_coa: { ref: [...] } }
            const list = Array.isArray(res)
                ? res
                : [...(res?.mother_coa ?? []), ...Object.values(res?.entity_coa ?? {}).flat()];
            return list.length
                ? { status: 'configured', summary: `${list.length} account(s)` }
                : { status: 'not-started', summary: 'No accounts created' };
        },
    },
    {
        key: 'journals',
        number: 7,
        group: 'Accounts & Books',
        title: 'Journals',
        description: 'Books that postings flow through (General, Purchase, Bank, …).',
        icon: 'solar:notebook-broken',
        external: true,
        href: '/accounting/voucher-type-management',
        permissionFeature: FEATURE_KEYS.VOUCHER_TYPE_MANAGEMENT,
        permissionAction: 'view',
        getStatus: async (cid, utilData) => {
            if (utilData && utilData.statistics) {
                const count = utilData.statistics.journal_counts ?? 0;
                return count > 0
                    ? { status: 'configured', summary: `${count} journal(s)` }
                    : { status: 'not-started', summary: 'No journals created' };
            }
            const res = await voucherTypeApi.get({ company_id: cid });
            const list = toArray(res?.results ?? res);
            return list.length
                ? { status: 'configured', summary: `${list.length} journal(s)` }
                : { status: 'not-started', summary: 'No journals created' };
        },
    },

    // ---------- Sub-ledger & Tax ----------
    {
        key: 'cost-centers',
        number: 8,
        group: 'Sub-ledger & Tax',
        title: 'Cost Centers',
        description: 'Required on every journal line for profitability analysis.',
        icon: 'solar:pie-chart-2-broken',
        permissionFeature: FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
        permissionAction: 'view',
        Component: CostCenterStep,
        getStatus: async (cid, utilData) => {
            const ccCount =
                utilData?.statistics?.cost_center_counts ??
                utilData?.statistics?.cost_centers_count;
            if (ccCount != null) {
                const count = ccCount ?? 0;
                return count > 0
                    ? { status: 'configured', summary: `${count} cost center${count === 1 ? '' : 's'}` }
                    : { status: 'not-started', summary: 'No cost centers' };
            }
            const res = await costCenterApi.getAll(cid);
            const list = toArray(res?.data ?? res?.results ?? res);
            return list.length
                ? { status: 'configured', summary: `${list.length} cost center${list.length === 1 ? '' : 's'}` }
                : { status: 'not-started', summary: 'No cost centers' };
        },
    },
    {
        key: 'subledger-policy',
        number: 9,
        group: 'Sub-ledger & Tax',
        title: 'Sub-ledger Policies',
        description: 'Tagging rules for control accounts (AP→supplier, AR→customer).',
        icon: 'solar:shield-check-broken',
        permissionFeature: FEATURE_KEYS.SUBLEDGER_POLICY,
        permissionAction: 'view',
        Component: SubLedgerPolicyStep,
        getStatus: async (cid, utilData) => {
            if (utilData && utilData.statistics) {
                const count = utilData.statistics.sub_ledger_policies_count ?? 0;
                return count > 0
                    ? { status: 'configured', summary: `${count} active policy${count === 1 ? '' : 's'}` }
                    : { status: 'not-started', summary: 'No policies configured' };
            }
            const res = await subLedgerApi.getAll(cid);
            const list = toArray(res?.results ?? res).filter((p) => p.is_active !== false);
            return list.length
                ? { status: 'configured', summary: `${list.length} active policy${list.length === 1 ? '' : 's'}` }
                : { status: 'not-started', summary: 'No policies configured' };
        },
    },
    {
        key: 'subsidiary-entity',
        number: 10,
        group: 'Sub-ledger & Tax',
        title: 'Subsidiary Entities',
        description: 'Registry of suppliers/customers/etc. used to tag GL lines.',
        icon: 'solar:users-group-rounded-broken',
        optional: true,
        permissionFeature: FEATURE_KEYS.SUBSIDIARY_ENTITY,
        permissionAction: 'view',
        Component: SubsidiaryEntityStep,
        getStatus: async (cid, utilData) => {
            if (utilData && utilData.statistics) {
                const count = utilData.statistics.sub_ledger_entities_count ?? 0;
                return count > 0
                    ? { status: 'configured', summary: `${count} entit${count === 1 ? 'y' : 'ies'}` }
                    : { status: 'optional', summary: 'Auto-created with suppliers/customers' };
            }
            const res = await subsidiaryEntityApi.getAll(cid);
            const list = toArray(res?.results ?? res);
            return list.length
                ? { status: 'configured', summary: `${list.length} entit${list.length === 1 ? 'y' : 'ies'}` }
                : { status: 'optional', summary: 'Auto-created with suppliers/customers' };
        },
    },
    {
        key: 'tax-code',
        number: 11,
        group: 'Sub-ledger & Tax',
        title: 'Tax Codes',
        description: 'Input VAT and withholding (AIT) rates mapped to GL accounts.',
        icon: 'solar:tag-price-broken',
        permissionFeature: FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
        permissionAction: 'view',
        Component: TaxCodeStep,
        getStatus: async (cid, utilData) => {
            if (utilData && utilData.statistics) {
                const count = utilData.statistics.tax_codes_count ?? 0;
                return count > 0
                    ? { status: 'configured', summary: `${count} tax code${count === 1 ? '' : 's'}` }
                    : { status: 'not-started', summary: 'No tax codes' };
            }
            const res = await taxCodeApi.getAll(cid);
            const list = toArray(res?.results ?? res);
            return list.length
                ? { status: 'configured', summary: `${list.length} tax code${list.length === 1 ? '' : 's'}` }
                : { status: 'not-started', summary: 'No tax codes' };
        },
    },

    // ---------- Module GL Wiring ----------
    {
        key: 'module-gl',
        number: 12,
        group: 'Module GL Wiring',
        title: 'Module GL Wiring',
        description: 'Default accounts/journals for Procurement, Treasury and Assets.',
        icon: 'solar:link-circle-broken',
        permissionFeature: FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
        permissionAction: 'view',
        Component: ModuleGLStep,
        getStatus: async (cid) => {
            const results = await Promise.allSettled([
                procurementAccountingConfigApi.getConfig(cid),
                treasuryConfigApi.get(cid)
            ]);
            for (const res of results) {
                if (res.status === 'rejected') {
                    const err = res.reason;
                    if (err?.status === 403) {
                        throw err;
                    }
                }
            }
            const proc = results[0].status === 'fulfilled' && !!results[0].value?.id;
            const treasury = results[1].status === 'fulfilled';
            const done = [proc, treasury].filter(Boolean).length;
            if (done === 0) return { status: 'not-started', summary: 'Procurement · Treasury · Assets' };
            if (done === 2) return { status: 'configured', summary: 'Procurement & Treasury wired' };
            return { status: 'incomplete', summary: `${done}/2 module configs set` };
        },
    },
];

export const getStepByKey = (key) => STEPS.find((s) => s.key === key);
