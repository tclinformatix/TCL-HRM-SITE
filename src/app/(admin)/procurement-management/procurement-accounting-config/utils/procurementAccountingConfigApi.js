import { erpHttp, normalizeParams } from '@/core';

export const PROCUREMENT_ACCOUNTING_CONFIG_BASE_PATH =
  '/api/procurement/procurement-accounting-config';

export const ACCOUNTING_CONFIG_SENTINEL_ID = '-1';

export function hasMissingAccountingConfigSentinel(data) {
  const rawAccounts = Array.isArray(data?.accounts)
    ? data.accounts
    : Array.isArray(data?.accounts?.results)
    ? data.accounts.results
    : [];
  return rawAccounts.some(
    (acc) => String(acc?.id ?? '') === ACCOUNTING_CONFIG_SENTINEL_ID
  );
}

export function stripAccountingConfigSentinel(accounts = []) {
  const list = Array.isArray(accounts)
    ? accounts
    : Array.isArray(accounts?.results)
    ? accounts.results
    : [];
  const noAccountingConfig = list.some(
    (acc) => String(acc?.id ?? '') === ACCOUNTING_CONFIG_SENTINEL_ID
  );
  return {
    accounts: list.filter(
      (acc) => String(acc?.id ?? '') !== ACCOUNTING_CONFIG_SENTINEL_ID
    ),
    noAccountingConfig,
  };
}

async function fetchAllPaginatedBlock(http, base, companyId, flagKey) {
  const all = [];
  let page = 1;
  while (page <= 50) {
    const res = await http.get(`${base}/utils/`, {
      params: normalizeParams({
        [flagKey]: 'true',
        company_id: companyId,
        [`${flagKey}_page`]: page,
      }),
    });
    const block = res?.[flagKey];
    if (Array.isArray(block)) {
      all.push(...block);
      break;
    }
    const results = Array.isArray(block?.results) ? block.results : [];
    all.push(...results);
    if (!block?.next || results.length === 0) break;
    page += 1;
  }
  return all;
}

export const procurementAccountingConfigApi = {
  basePath: PROCUREMENT_ACCOUNTING_CONFIG_BASE_PATH,

  getUtils: (params = {}) => {
    const query = { ...(params || {}) };
    if (query.companyId && !query.company_id) {
      query.company_id = query.companyId;
      delete query.companyId;
    }
    if (!Object.keys(query).length) {
      query.static = 'true';
    }
    return erpHttp.get(`${PROCUREMENT_ACCOUNTING_CONFIG_BASE_PATH}/utils/`, {
      params: normalizeParams(query),
    });
  },

  getCompanies: () =>
    erpHttp.get(`${PROCUREMENT_ACCOUNTING_CONFIG_BASE_PATH}/utils/`, {
      params: { static: 'true' },
    }),

  getCompanyUtils: async (companyId) => {
    if (!companyId) {
      return { accounts: [], journal: [], noAccountingConfig: false };
    }
    const [rawAccounts, journal] = await Promise.all([
      fetchAllPaginatedBlock(
        erpHttp,
        PROCUREMENT_ACCOUNTING_CONFIG_BASE_PATH,
        companyId,
        'accounts'
      ),
      fetchAllPaginatedBlock(
        erpHttp,
        PROCUREMENT_ACCOUNTING_CONFIG_BASE_PATH,
        companyId,
        'journal'
      ),
    ]);
    const { accounts, noAccountingConfig } =
      stripAccountingConfigSentinel(rawAccounts);
    return {
      accounts,
      journal,
      noAccountingConfig,
    };
  },

  getConfig: (companyId) =>
    erpHttp.get(`${PROCUREMENT_ACCOUNTING_CONFIG_BASE_PATH}/get-config/`, {
      params: { company_id: companyId },
    }),

  setConfig: (data) =>
    erpHttp.post(`${PROCUREMENT_ACCOUNTING_CONFIG_BASE_PATH}/set-config/`, data),

  getHistory: (id) =>
    erpHttp.get(
      `${PROCUREMENT_ACCOUNTING_CONFIG_BASE_PATH}/${id}/get-procurement-accounting-config-history/`
    ),

  getModelHistory: () =>
    erpHttp.get(
      `${PROCUREMENT_ACCOUNTING_CONFIG_BASE_PATH}/get-procurement-accounting-config-model-history/`
    ),
};

export default procurementAccountingConfigApi;
