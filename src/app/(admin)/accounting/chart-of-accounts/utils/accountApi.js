import { erpHttp, normalizeParams } from '@/core';
import { downloadBlobResponse } from '@/utils/downloadBlob';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import { ACCOUNT_BASE_PATH, ACCOUNT_UTILS_URL } from '../config/module.config';

const BASE = ACCOUNT_BASE_PATH;

/** Opened through the PDF preview proxy, which allows this exact route. */
export const COA_PDF_PATH = `${BASE}/export/pdf/`;

const buildQueryParams = (baseParams = {}, extraFilters = {}) =>
  normalizeParams({ ...baseParams, ...extraFilters });

export const accountApi = {
  basePath: BASE,

  get: (params = {}) =>
    erpHttp.get(`${BASE}/get-accounts/`, {
      params: normalizeParams(params, {
        keyMap: { company: 'company_uuid', companyId: 'company_uuid', company_id: 'company_uuid' },
      }),
    }),

  getAll: (companyId = null, extraFilters = {}) =>
    erpHttp.get(`${BASE}/get-accounts/`, {
      params: buildQueryParams(
        companyId ? { company_uuid: companyId } : {},
        extraFilters
      ),
    }),

  getRoots: (companyId = null, extraFilters = {}) =>
    erpHttp.get(`${BASE}/get-accounts/`, {
      params: buildQueryParams(
        { lazy: 'true', ...(companyId ? { company_uuid: companyId } : {}) },
        extraFilters
      ),
    }),

  getExpandedAll: (companyId = null, extraFilters = {}) =>
    erpHttp.get(`${BASE}/get-accounts/`, {
      params: buildQueryParams(
        { expand_all: 'true', ...(companyId ? { company_uuid: companyId } : {}) },
        extraFilters
      ),
    }),

  getChildren: (companyId, parentId, extraFilters = {}) =>
    erpHttp.get(`${BASE}/get-accounts/`, {
      params: buildQueryParams(
        {
          lazy: 'true',
          parent_id: parentId,
          ...(companyId ? { company_uuid: companyId } : {}),
        },
        extraFilters
      ),
    }),

  getById: (id, params = {}) =>
    erpHttp.get(`${BASE}/${id}/get-account/`, {
      params: normalizeParams(params),
    }),

  searchAccounts: (companyId, q) =>
    erpHttp.get(`${BASE}/search-accounts/`, {
      params: buildQueryParams({
        q,
        ...(companyId ? { company_uuid: companyId } : {}),
      }),
    }),

  getUtils: (companyIdOrParams = null) => {
    if (
      companyIdOrParams &&
      typeof companyIdOrParams === 'object' &&
      !Array.isArray(companyIdOrParams)
    ) {
      return erpHttp.get(ACCOUNT_UTILS_URL, {
        params: normalizeParams(companyIdOrParams),
      });
    }
    if (!companyIdOrParams) {
      return erpHttp.get(ACCOUNT_UTILS_URL, { params: { static: 'true' } });
    }
    return erpHttp.get(ACCOUNT_UTILS_URL, {
      params: {
        static: 'true',
        accouting_configuration_info: 'true',
        account_count_per_company: 'true',
        company_id: companyIdOrParams,
      },
    });
  },

  getCoaEntityIds: (companyId, entityType) =>
    erpHttp.get(`${BASE}/get-entity/`, {
      params: { company_uuid: companyId, entity_type: entityType },
    }),

  create: (data) => erpHttp.post(`${BASE}/create-account/`, data),

  update: (id, data) => erpHttp.put(`${BASE}/${id}/update-account/`, data),

  delete: (id) => erpHttp.delete(`${BASE}/${id}/delete-account/`),

  getHistory: (id = null) =>
    id
      ? erpHttp.get(`${BASE}/${id}/get-account-history/`)
      : erpHttp.get(`${BASE}/get-account-model-history/`),

  getModelHistory: () => erpHttp.get(`${BASE}/get-account-model-history/`),

  /**
   * Download the filtered chart of accounts, keeping the server's filename
   * (erpHttp.blob drops the response headers that carry it).
   * @param {'excel'|'json'} format
   * @param {string} query - company_id, account_type, show_inactive, search
   */
  downloadExport: async (format, query) => {
    const response = await authenticatedFetch(
      `${erpHttp.baseUrl}${BASE}/export/${format}/?${query}`
    );
    return downloadBlobResponse(
      response,
      `chart-of-accounts.${format === 'excel' ? 'xlsx' : 'json'}`
    );
  },
};

accountApi.getUtils._scopeKey = ACCOUNT_UTILS_URL;

export default accountApi;
