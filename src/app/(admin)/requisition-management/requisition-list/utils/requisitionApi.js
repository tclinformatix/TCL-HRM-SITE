import { createCrudApi, erpHttp } from '@/core';

export const REQUISITION_BASE_PATH = '/api/requisition-management/requisitions';
export const REQUISITION_UTILS_URL =
  '/api/requisition-management/requisition-management-utils/informations/utils/';
export const REQUISITION_EMPLOYEES_SEARCH_URL =
  '/api/requisition-management/requisition-management-utils/employees/';

/**
 * Unwrap a MetadataBuilder paginated block (`{ count, next, results }`) or raw array
 * into a flat array of items.
 *
 * @param {any} block
 * @returns {Array}
 */
export function unwrapMetadataPage(block) {
  if (Array.isArray(block)) return block;
  if (block && typeof block === 'object' && Array.isArray(block.results)) {
    return block.results;
  }
  return [];
}

export const requisitionApi = createCrudApi(REQUISITION_BASE_PATH, {
  client: erpHttp,
  companyParamKey: 'company_id',
  listPath: '/fetch-requisitions/',
  detailPath: '/get-requisition/',
  createPath: '/create-requisition/',
  updatePath: '/update-requisition/',
  deletePath: '/delete-requisition/',
  historyPath: '/get-history/',
  modelHistoryPath: '/get-model-history/',
  utilsUrl: REQUISITION_UTILS_URL,
  updateMethod: 'patch',
  custom: ({ base, http, normalizeParams }) => ({
    submit: (id) => http.post(`${base}/${id}/submit-requisition/`),
    reopen: (id) => http.post(`${base}/${id}/reopen-requisition/`),
    getSummary: () => http.get(`${base}/get-summary/`),
    searchEmployees: (companyId = null, search = '') =>
      http.get(REQUISITION_EMPLOYEES_SEARCH_URL, {
        params: normalizeParams({
          company_id: companyId,
          search,
        }),
      }),
    getManagementUtils: (params = {}) =>
      http.get(REQUISITION_UTILS_URL, {
        params: normalizeParams(params),
      }),
  }),
});

export default requisitionApi;
