import { createCrudApi, erpHttp } from '@/core';

export const GL_RECON_ROOT_PATH = '/api/inventory-management/gl-reconciliation';
export const GL_RECONCILIATION_BASE_PATH = `${GL_RECON_ROOT_PATH}/reconciliation`;
export const GL_RECONCILIATION_UTILS_URL = `${GL_RECONCILIATION_BASE_PATH}/utils/`;
export const GL_CONTROL_ACCOUNT_BASE_PATH = `${GL_RECON_ROOT_PATH}/control-account`;

const cleanParams = (obj = {}) =>
  Object.fromEntries(
    Object.entries(obj || {}).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  );

export const glReconciliationApi = createCrudApi(GL_RECONCILIATION_BASE_PATH, {
  service: 'erp',
  utilsUrl: GL_RECONCILIATION_UTILS_URL,
  custom: ({ base, http: client }) => ({
    getUtils: (paramsOrCompanyId = {}) => {
      const params =
        paramsOrCompanyId && typeof paramsOrCompanyId === 'object'
          ? paramsOrCompanyId
          : paramsOrCompanyId
            ? {
                company_id: paramsOrCompanyId,
                static: 'true',
                periods: 'true',
                warehouses: 'true',
                cost_centers: 'true',
              }
            : { static: 'true' };
      return client.get(GL_RECONCILIATION_UTILS_URL, { params });
    },

    preview: (companyId, { asOf, warehouse, detailed = true } = {}) =>
      client.get(`${base}/preview/`, {
        params: cleanParams({
          company_id: companyId,
          as_of: asOf,
          warehouse,
          detailed,
        }),
      }),

    /** Legacy positional list signature kept alongside CrudApi's object get(params). */
    list: (companyId, pageSize = 10, page = 1, filters = {}) =>
      client.get(`${base}/fetch/`, {
        params: {
          company_id: companyId,
          page_size: pageSize,
          page,
          ...cleanParams(filters),
        },
      }),

    getDetails: (id) => client.get(`${base}/${id}/detail/`),

    run: (id) => client.post(`${base}/${id}/run/`, {}),
    submit: (id) => client.post(`${base}/${id}/submit/`, {}),
    approve: (id) => client.post(`${base}/${id}/approve/`, {}),
    reject: (id, reasonOrPayload) =>
      client.post(
        `${base}/${id}/reject/`,
        typeof reasonOrPayload === 'string'
          ? { reason: reasonOrPayload }
          : reasonOrPayload || {}
      ),
    reopen: (id, reasonOrPayload) =>
      client.post(
        `${base}/${id}/reopen/`,
        typeof reasonOrPayload === 'string'
          ? { reason: reasonOrPayload }
          : reasonOrPayload || {}
      ),
    setOverride: (id, overrideReason) =>
      client.post(`${base}/${id}/override/`, { override_reason: overrideReason }),

    routeLine: (id, payload) => client.post(`${base}/${id}/route-line/`, payload || {}),

    // Control account registry
    listControlAccounts: (companyId, isActive) =>
      erpHttp.get(`${GL_CONTROL_ACCOUNT_BASE_PATH}/fetch/`, {
        params: cleanParams({ company_id: companyId, is_active: isActive }),
      }),
    listUnregisteredAccounts: (companyId) =>
      erpHttp.get(`${GL_CONTROL_ACCOUNT_BASE_PATH}/unregistered/`, {
        params: cleanParams({ company_id: companyId }),
      }),
    seedControlAccounts: (companyId, dryRun = false) =>
      erpHttp.post(`${GL_CONTROL_ACCOUNT_BASE_PATH}/seed/`, {
        company_id: companyId,
        dry_run: dryRun,
      }),
    createControlAccount: (payload) =>
      erpHttp.post(`${GL_CONTROL_ACCOUNT_BASE_PATH}/create/`, payload || {}),
    updateControlAccount: (id, payload) =>
      erpHttp.patch(`${GL_CONTROL_ACCOUNT_BASE_PATH}/${id}/update/`, payload || {}),
  }),
});

export default glReconciliationApi;
