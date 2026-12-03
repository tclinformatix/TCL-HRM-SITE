import { createCrudApi } from '@/core';
import { MY_ENCASHMENT_REQUESTS_CONFIG } from '../config/module.config';

const baseApi = createCrudApi(MY_ENCASHMENT_REQUESTS_CONFIG.apiBasePath, {
  listPath: '/fetch/',
  detailPath: '/details/',
  includeDelete: false,
  includeHistory: false,
  defaultPageSize: 20,
  custom: ({ base, http }) => ({
    /**
     * Fetch employee encashable calculation and policy eligibility
     */
    getEncashable: () =>
      http.get(`${base}/utils/`, { params: { encashable: 'true' } }),

    /**
     * Cancel an encashment request
     */
    cancel: (id) => http.patch(`${base}/${id}/cancel/`, {}),

    /**
     * Submit an encashment request for approval
     */
    submit: (id) => http.post(`${base}/${id}/submit/`, {}),
  }),
});

/**
 * Standardized REST API client for My Encashment Requests module.
 * Built on createCrudApi + httpClient while preserving positional (page, pageSize, search, filters) support.
 */
export const employeeEncashmentApi = {
  ...baseApi,
  get: (paramsOrPage = {}, pageSize = 20, search = '', filters = {}) => {
    const paramsObj =
      typeof paramsOrPage === 'object' && paramsOrPage !== null
        ? paramsOrPage
        : {
            page: paramsOrPage,
            page_size: pageSize,
            search,
            ...filters,
          };
    return baseApi.get(paramsObj);
  },
};

export default employeeEncashmentApi;
