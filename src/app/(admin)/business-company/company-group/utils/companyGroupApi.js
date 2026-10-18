import { http } from '@/utils/httpClient';
import {
  getCountryOptions,
  getCountryName,
  getCountryFlag,
  getCityOptions,
} from '@/utils/geoData';
import { COMPANY_GROUP_CONFIG } from '../config/module.config';

const BASE = COMPANY_GROUP_CONFIG.apiBasePath;

export { getCountryOptions, getCountryName, getCountryFlag, getCityOptions };

/**
 * Convert plain object to FormData for multipart upload.
 * `clearEmpty` (updates only): send empty strings so optional fields can be cleared.
 */
export const toFormData = (data, { clearEmpty = false } = {}) => {
  if (typeof FormData !== 'undefined' && data instanceof FormData) return data;
  const formData = new FormData();
  Object.entries(data || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      if (typeof File !== 'undefined' && value instanceof File) {
        formData.append(key, value);
      } else if (typeof value === 'string') {
        if (value.trim() !== '' || clearEmpty) {
          formData.append(key, value.trim());
        }
      } else if (typeof value === 'number' || typeof value === 'boolean') {
        formData.append(key, String(value));
      }
    }
  });
  return formData;
};

export const companyGroupApi = {
  getUtils: async (params = {}) => {
    try {
      const res = await http.get(`${BASE}/utils/`, { params });
      return res || { countries: getCountryOptions() };
    } catch (_) {
      return { countries: getCountryOptions() };
    }
  },

  get: (compIdOrParams, page = 1, pageSize = 20, search = '', filters = {}) => {
    let params = {};

    if (typeof compIdOrParams === 'object' && compIdOrParams !== null) {
      const {
        pageSize: ps,
        page_size,
        search: s,
        filters: f = {},
        companyId: _cid,
        company_id: _cid2,
        ...rest
      } = compIdOrParams;

      params = {
        page_size: ps || page_size,
        search: s || undefined,
        ...rest,
        ...(typeof f === 'object' ? f : {}),
      };
    } else {
      params = {
        page,
        page_size: pageSize,
        search: search || undefined,
        ...(typeof filters === 'object' ? filters : {}),
      };
    }

    // Clean undefined/null/empty keys
    Object.keys(params).forEach((key) => {
      if (params[key] === undefined || params[key] === null || params[key] === '') {
        delete params[key];
      }
    });

    return http.get(`${BASE}/fetch-all/`, { params });
  },

  getById: (id, params = {}) => http.get(`${BASE}/${id}/detail/`, { params }),

  create: (payload) => {
    const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData;
    const hasFiles =
      !isFormData &&
      payload &&
      typeof payload === 'object' &&
      Object.values(payload).some(
        (val) => typeof File !== 'undefined' && (val instanceof File || val instanceof Blob)
      );

    const body = hasFiles ? toFormData(payload) : payload;
    return http.post(`${BASE}/create/`, body);
  },

  update: (id, payload) => {
    const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData;
    const hasFiles =
      !isFormData &&
      payload &&
      typeof payload === 'object' &&
      Object.values(payload).some(
        (val) => typeof File !== 'undefined' && (val instanceof File || val instanceof Blob)
      );

    const body = hasFiles ? toFormData(payload, { clearEmpty: true }) : payload;
    return http.patch(`${BASE}/${id}/update/`, body);
  },

  delete: (id) => http.delete(`${BASE}/${id}/delete/`),

  getHistory: (id = null) => {
    const url = id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`;
    return http.get(url);
  },

  getModelHistory: (params = {}) => http.get(`${BASE}/model-history/`, { params }),
};

export default companyGroupApi;
