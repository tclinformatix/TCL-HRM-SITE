import { createCrudApi, erpHttp } from '@/core';

export const STOCK_BALANCE_BASE_PATH = '/api/inventory-management/stock/balance';
export const STOCK_BALANCE_UTILS_URL = `${STOCK_BALANCE_BASE_PATH}/utils/`;
export const STOCK_LEDGER_BASE_PATH = '/api/inventory-management/stock/ledger';
export const STOCK_LEDGER_UTILS_URL = `${STOCK_LEDGER_BASE_PATH}/utils/`;
export const STOCK_ANALYTICS_BASE_PATH = '/api/inventory-management/stock/analytics';
export const STOCK_ANALYTICS_UTILS_URL = `${STOCK_ANALYTICS_BASE_PATH}/utils/`;

export const stockBalanceApi = createCrudApi(STOCK_BALANCE_BASE_PATH, {
  service: 'erp',
  utilsUrl: STOCK_BALANCE_UTILS_URL,
  custom: ({ base, http: client }) => ({
    getHistory: (pk) => client.get(`${base}/${pk}/get-warehouse-stock-balance-history/`),
    getModelHistory: (params) =>
      client.get(`${base}/get-warehouse-stock-balance-model-history/`, { params }),
  }),
});

export const stockLedgerApi = createCrudApi(STOCK_LEDGER_BASE_PATH, {
  service: 'erp',
  utilsUrl: STOCK_LEDGER_UTILS_URL,
});

export const stockAnalyticsApi = {
  getUtils: (paramsOrCompanyId = {}) => {
    const params =
      paramsOrCompanyId && typeof paramsOrCompanyId === 'object'
        ? paramsOrCompanyId
        : paramsOrCompanyId
          ? { company_id: paramsOrCompanyId, static: 'true', warehouses: 'true' }
          : { static: 'true' };
    return erpHttp.get(STOCK_ANALYTICS_UTILS_URL, { params });
  },
  valuation: (params) => erpHttp.get(`${STOCK_ANALYTICS_BASE_PATH}/valuation/`, { params }),
  aging: (params) => erpHttp.get(`${STOCK_ANALYTICS_BASE_PATH}/aging/`, { params }),
  abc: (params) => erpHttp.get(`${STOCK_ANALYTICS_BASE_PATH}/abc/`, { params }),
  glReconciliation: (params) =>
    erpHttp.get(`${STOCK_ANALYTICS_BASE_PATH}/gl-reconciliation/`, { params }),
};

const cleanFilterParams = (extra = {}) =>
  Object.fromEntries(
    Object.entries(extra || {}).filter(
      ([, v]) => v !== undefined && v !== null && v !== ''
    )
  );

/**
 * Legacy-compatible aggregator preserved for `inventoryReportApi` and `StockAnalyticsTab`.
 */
export const stockManagementApi = {
  getBalanceUtils: (companyId = '') =>
    erpHttp.get(STOCK_BALANCE_UTILS_URL, {
      params: companyId
        ? { company_id: companyId, static: 'true', warehouses: 'true', items: 'true' }
        : { static: 'true' },
    }),

  fetchBalance: (companyId, pageSize = 10, page = 1, filters = {}) =>
    erpHttp.get(`${STOCK_BALANCE_BASE_PATH}/fetch/`, {
      params: {
        company_id: companyId,
        page_size: pageSize,
        page,
        ...cleanFilterParams(filters),
      },
    }),

  getLedgerUtils: (companyId = '') =>
    erpHttp.get(STOCK_LEDGER_UTILS_URL, {
      params: companyId
        ? {
            company_id: companyId,
            static: 'true',
            warehouses: 'true',
            items: 'true',
            grns: 'true',
          }
        : { static: 'true' },
    }),

  fetchLedger: (companyId, pageSize = 10, page = 1, filters = {}) =>
    erpHttp.get(`${STOCK_LEDGER_BASE_PATH}/fetch/`, {
      params: {
        company_id: companyId,
        page_size: pageSize,
        page,
        ...cleanFilterParams(filters),
      },
    }),

  fetchValuation: (companyId, pageSizeOrFilters = 10, page = 1, filters = {}) => {
    const isFiltersObj =
      pageSizeOrFilters && typeof pageSizeOrFilters === 'object' && !Array.isArray(pageSizeOrFilters);
    const params = isFiltersObj
      ? { company_id: companyId, ...cleanFilterParams(pageSizeOrFilters) }
      : {
          company_id: companyId,
          page_size: pageSizeOrFilters,
          page,
          ...cleanFilterParams(filters),
        };
    return erpHttp.get(`${STOCK_ANALYTICS_BASE_PATH}/valuation/`, { params });
  },

  fetchAging: (companyId, filters = {}) =>
    erpHttp.get(`${STOCK_ANALYTICS_BASE_PATH}/aging/`, {
      params: { company_id: companyId, ...cleanFilterParams(filters) },
    }),

  fetchABC: (companyId, filters = {}) =>
    erpHttp.get(`${STOCK_ANALYTICS_BASE_PATH}/abc/`, {
      params: { company_id: companyId, ...cleanFilterParams(filters) },
    }),

  fetchGLRecon: (companyId) =>
    erpHttp.get(`${STOCK_ANALYTICS_BASE_PATH}/gl-reconciliation/`, {
      params: { company_id: companyId },
    }),

  getAnalyticsUtils: (paramsOrCompanyId = '') => stockAnalyticsApi.getUtils(paramsOrCompanyId),
};

export default stockManagementApi;
