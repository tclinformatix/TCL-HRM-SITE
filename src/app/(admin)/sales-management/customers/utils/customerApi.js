import { createBulkApi } from '@/components/bulk/bulkUploadApi';
import { createCrudApi, erpHttp, normalizeParams } from '@/core';

export const ERP_COMPANY_UTILS_URL =
  '/api/accounting/accounting-utils/journal-entries/utils/';

export const CUSTOMERS_BASE_PATH = '/api/customer-management/customers';
export const CUSTOMER_GROUPS_BASE_PATH =
  '/api/customer-management/customer-groups';
export const PAYMENT_TERMS_BASE_PATH =
  '/api/customer-management/payment-terms';

const unwrap = (res) => res?.data ?? res;

export const customersCrudApi = createCrudApi(CUSTOMERS_BASE_PATH, {
  client: erpHttp,
  companyParamKey: 'company',
  utilsUrl: ERP_COMPANY_UTILS_URL,
  listPath: '/fetch/',
  detailPath: '/detail/',
  createPath: '/create/',
  updatePath: '/update/',
  deletePath: '/delete/',
  historyPath: '/get-history/',
  modelHistoryPath: '/get-model-history/',
  updateMethod: 'put',
  custom: ({ base, http }) => ({
    getById: async (id, params = {}) =>
      unwrap(
        await http.get(`${base}/${id}/detail/`, {
          params: normalizeParams(params),
        })
      ),

    getDropdown: (companyOrParams, params = {}) => {
      const query =
        companyOrParams && typeof companyOrParams === 'object'
          ? companyOrParams
          : { company: companyOrParams, ...params };
      return http.get(`${base}/dropdown/`, { params: normalizeParams(query) });
    },

    getLookups: (company) =>
      http.get(`${base}/lookups/`, { params: normalizeParams({ company }) }),

    creditHold: (id, hold, reason = '') =>
      http.post(`${base}/${id}/credit-hold/`, { hold, reason }),

    getCredit: (id) => http.get(`${base}/${id}/credit/`),
    getOverview: (id) => http.get(`${base}/${id}/overview/`),
  }),
});

export const customerGroupsCrudApi = createCrudApi(CUSTOMER_GROUPS_BASE_PATH, {
  client: erpHttp,
  companyParamKey: 'company',
  utilsUrl: ERP_COMPANY_UTILS_URL,
  listPath: '/fetch/',
  createPath: '/create/',
  updatePath: '/update/',
  deletePath: '/delete/',
  historyPath: '/get-history/',
  modelHistoryPath: '/get-model-history/',
  updateMethod: 'put',
  custom: ({ base, http }) => ({
    getDropdown: (companyOrParams) => {
      const params =
        companyOrParams && typeof companyOrParams === 'object'
          ? {
              company:
                companyOrParams.company || companyOrParams.company_id || '',
              search: companyOrParams.search,
            }
          : { company: companyOrParams || '' };
      return http.get(`${base}/dropdown/`, { params: normalizeParams(params) });
    },
    getLookups: (company) =>
      http.get(`${CUSTOMERS_BASE_PATH}/lookups/`, {
        params: normalizeParams({ company }),
      }),
  }),
});

export const paymentTermsCrudApi = createCrudApi(PAYMENT_TERMS_BASE_PATH, {
  client: erpHttp,
  companyParamKey: 'company',
  utilsUrl: ERP_COMPANY_UTILS_URL,
  listPath: '/fetch/',
  createPath: '/create/',
  updatePath: '/update/',
  deletePath: '/delete/',
  historyPath: '/get-history/',
  modelHistoryPath: '/get-model-history/',
  updateMethod: 'put',
  custom: ({ base, http }) => ({
    getDropdown: (company) =>
      http.get(`${base}/dropdown/`, { params: normalizeParams({ company }) }),
    getSchedule: (id, date, amount) =>
      http.get(`${base}/${id}/schedule/`, {
        params: normalizeParams({ date, amount }),
      }),
  }),
});

export const customerBulkApi = createBulkApi(`${CUSTOMERS_BASE_PATH}/bulk`);

// Backward-compatible namespace preserved for any consumers referencing customerApi.*
export const customerApi = {
  customers: {
    fetch: (query = {}) =>
      erpHttp.get(`${CUSTOMERS_BASE_PATH}/fetch/`, {
        params: normalizeParams(query),
      }),
    dropdown: (company, params = {}) =>
      erpHttp.get(`${CUSTOMERS_BASE_PATH}/dropdown/`, {
        params: normalizeParams({ company, ...params }),
      }),
    lookups: (company) =>
      erpHttp.get(`${CUSTOMERS_BASE_PATH}/lookups/`, {
        params: normalizeParams({ company }),
      }),
    detail: (id) => erpHttp.get(`${CUSTOMERS_BASE_PATH}/${id}/detail/`),
    create: (data) => erpHttp.post(`${CUSTOMERS_BASE_PATH}/create/`, data),
    update: (id, data) => erpHttp.put(`${CUSTOMERS_BASE_PATH}/${id}/update/`, data),
    remove: (id) => erpHttp.delete(`${CUSTOMERS_BASE_PATH}/${id}/delete/`),
    creditHold: (id, hold, reason) =>
      erpHttp.post(`${CUSTOMERS_BASE_PATH}/${id}/credit-hold/`, { hold, reason }),
    credit: (id) => erpHttp.get(`${CUSTOMERS_BASE_PATH}/${id}/credit/`),
    overview: (id) => erpHttp.get(`${CUSTOMERS_BASE_PATH}/${id}/overview/`),
    history: (id) => erpHttp.get(`${CUSTOMERS_BASE_PATH}/${id}/get-history/`),
    modelHistory: () => erpHttp.get(`${CUSTOMERS_BASE_PATH}/get-model-history/`),
  },
  groups: {
    fetch: (query = {}) =>
      erpHttp.get(`${CUSTOMER_GROUPS_BASE_PATH}/fetch/`, {
        params: normalizeParams(query),
      }),
    dropdown: (company) =>
      erpHttp.get(`${CUSTOMER_GROUPS_BASE_PATH}/dropdown/`, {
        params: normalizeParams({ company }),
      }),
    create: (data) => erpHttp.post(`${CUSTOMER_GROUPS_BASE_PATH}/create/`, data),
    update: (id, data) =>
      erpHttp.put(`${CUSTOMER_GROUPS_BASE_PATH}/${id}/update/`, data),
    remove: (id) => erpHttp.delete(`${CUSTOMER_GROUPS_BASE_PATH}/${id}/delete/`),
    modelHistory: () =>
      erpHttp.get(`${CUSTOMER_GROUPS_BASE_PATH}/get-model-history/`),
  },
  terms: {
    fetch: (query = {}) =>
      erpHttp.get(`${PAYMENT_TERMS_BASE_PATH}/fetch/`, {
        params: normalizeParams(query),
      }),
    dropdown: (company) =>
      erpHttp.get(`${PAYMENT_TERMS_BASE_PATH}/dropdown/`, {
        params: normalizeParams({ company }),
      }),
    create: (data) => erpHttp.post(`${PAYMENT_TERMS_BASE_PATH}/create/`, data),
    update: (id, data) =>
      erpHttp.put(`${PAYMENT_TERMS_BASE_PATH}/${id}/update/`, data),
    remove: (id) => erpHttp.delete(`${PAYMENT_TERMS_BASE_PATH}/${id}/delete/`),
    schedule: (id, date, amount) =>
      erpHttp.get(`${PAYMENT_TERMS_BASE_PATH}/${id}/schedule/`, {
        params: normalizeParams({ date, amount }),
      }),
    modelHistory: () =>
      erpHttp.get(`${PAYMENT_TERMS_BASE_PATH}/get-model-history/`),
  },
};

export default customersCrudApi;
