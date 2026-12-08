import { createCrudApi, erpHttp, normalizeParams } from '@/core';

export const PRICE_LISTS_BASE_PATH = '/api/sales/price-lists';
export const ERP_COMPANY_UTILS_URL =
  '/api/accounting/accounting-utils/journal-entries/utils/';

const unwrap = (res) => res?.data ?? res;

export const priceListApi = createCrudApi(PRICE_LISTS_BASE_PATH, {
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

    getLookups: (company) =>
      http.get(`${base}/lookups/`, { params: normalizeParams({ company }) }),

    getItems: (company, search = '') =>
      http.get(`${base}/items/`, {
        params: normalizeParams({ company, search }),
      }),

    resolvePrice: (params = {}) =>
      http.get(`${base}/resolve/`, { params: normalizeParams(params) }),

    submit: (id) => http.post(`${base}/${id}/submit-approval/`),

    submitApproval: (id) => http.post(`${base}/${id}/submit-approval/`),

    newVersion: (id, validFrom) =>
      http.post(
        `${base}/${id}/new-version/`,
        validFrom ? { valid_from: validFrom } : {}
      ),

    archive: (id) => http.post(`${base}/${id}/archive/`),
  }),
});

export default priceListApi;
