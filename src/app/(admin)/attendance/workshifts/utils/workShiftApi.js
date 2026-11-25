import { http } from '@/utils/httpClient';
import { WORKSHIFTS_CONFIG } from '../config/module.config';

const BASE = WORKSHIFTS_CONFIG.apiBasePath;

const normalizeParams = (params = {}) => {
  const resolved = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      const normalizedKey =
        key === 'companyId' ? 'company_id' : key === 'pageSize' ? 'page_size' : key;
      resolved[normalizedKey] = value;
    }
  });
  return resolved;
};

/**
 * Standardized Work Shift API Client powered by authenticated httpClient.
 */
export const workShiftApi = {
  basePath: BASE,

  getUtils: (params = {}) => http.get(`${BASE}/utils/`, { params: normalizeParams(params) }),

  get: (companyIdOrParams = {}, page = 1, pageSize = 10, search = '', filters = {}) => {
    const rawParams =
      typeof companyIdOrParams === 'object' && companyIdOrParams !== null
        ? companyIdOrParams
        : {
            company_id: companyIdOrParams,
            page,
            page_size: pageSize,
            search,
            ...filters,
          };
    return http.get(`${BASE}/fetch-all/`, { params: normalizeParams(rawParams) });
  },

  getById: (id, options = {}) => http.get(`${BASE}/${id}/details/`, options),

  create: (data) => http.post(`${BASE}/create/`, data),

  update: (id, data) => http.patch(`${BASE}/${id}/update/`, data),

  delete: (id) => http.delete(`${BASE}/${id}/delete/`),

  getHistory: (id = null) =>
    http.get(id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`),

  getModelHistory: () => http.get(`${BASE}/model-history/`),

  fetchEmployees: (idOrParams, pageSize, pageNum, filters = {}) => {
    let workShiftId = idOrParams;
    let params = {
      page: pageNum || 1,
      page_size: pageSize || 10,
      ...filters,
    };

    if (typeof idOrParams === 'object' && idOrParams !== null) {
      const {
        companyId,
        id,
        workShiftId: wsId,
        page = 1,
        pageSize: ps,
        page_size,
        ...rest
      } = idOrParams;
      workShiftId = wsId || id || companyId;
      params = {
        page,
        page_size: page_size ?? ps ?? 10,
        ...rest,
      };
    }

    return http.get(`${BASE}/${workShiftId}/fetch-workshift-employees/`, {
      params: normalizeParams(params),
    });
  },
};

export default workShiftApi;
