import { createCrudApi } from '@/core';
import {
  getCountryOptions,
  getCountryName,
  getCountryFlag,
  getCityOptions,
} from '@/utils/geoData';
import { COMPANY_GROUP_CONFIG } from '../config/module.config';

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

const hasBinaryAttachment = (payload) => {
  const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData;
  return (
    !isFormData &&
    payload &&
    typeof payload === 'object' &&
    Object.values(payload).some(
      (val) => typeof File !== 'undefined' && (val instanceof File || val instanceof Blob)
    )
  );
};

const ASSET_KEYS = ['logo', 'big_logo', 'small_logo', 'favicon'];

const stripNullAssetFields = (payload) => {
  if (
    !payload ||
    typeof payload !== 'object' ||
    (typeof FormData !== 'undefined' && payload instanceof FormData)
  ) {
    return payload;
  }
  const next = { ...payload };
  ASSET_KEYS.forEach((key) => {
    if (next[key] === null || next[key] === undefined) {
      delete next[key];
    }
  });
  return next;
};

export const companyGroupApi = createCrudApi(COMPANY_GROUP_CONFIG.apiBasePath, {
  listPath: '/fetch-all/',
  detailPath: '/detail/',
  transformListParams: (params) => {
    const next = { ...params };
    delete next.company_id;
    return next;
  },
  custom: ({ base, http }) => ({
    getUtils: async (params = {}) => {
      try {
        const res = await http.get(`${base}/utils/`, { params });
        return res || { countries: getCountryOptions() };
      } catch (_) {
        return { countries: getCountryOptions() };
      }
    },

    create: (payload) => {
      const body = hasBinaryAttachment(payload)
        ? toFormData(payload)
        : stripNullAssetFields(payload);
      return http.post(`${base}/create/`, body);
    },

    update: (id, payload) => {
      const body = hasBinaryAttachment(payload)
        ? toFormData(payload, { clearEmpty: true })
        : stripNullAssetFields(payload);
      return http.patch(`${base}/${id}/update/`, body);
    },
  }),
});

export default companyGroupApi;
