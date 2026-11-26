import BaseURL from '@/components/utils/BaseURL';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';

export const DEFAULT_PARAM_KEY_MAP = {
  companyId: 'company_id',
  locationId: 'location_id',
  departmentId: 'department_id',
  designationId: 'designation_id',
  employeeId: 'employee_id',
  employeeStatus: 'employee_status',
  startDate: 'start_date',
  endDate: 'end_date',
  trendDays: 'trend_days',
  pageSize: 'page_size',
};

/**
 * Normalizes API query parameters: strips null/undefined/empty string values,
 * optionally omits specified keys, and maps camelCase keys (e.g. companyId, pageSize)
 * to backend snake_case query parameter names.
 *
 * @param {Record<string, any>} [params={}]
 * @param {{ keyMap?: Record<string, string>, omitKeys?: string[] }} [options={}]
 * @returns {Record<string, any>}
 */
export const normalizeParams = (params = {}, { keyMap, omitKeys = [] } = {}) => {
  if (!params || typeof params !== 'object') return {};
  const omit = omitKeys.length > 0 ? new Set(omitKeys) : null;
  const resolvedMap = keyMap ? { ...DEFAULT_PARAM_KEY_MAP, ...keyMap } : DEFAULT_PARAM_KEY_MAP;
  const out = {};

  Object.entries(params).forEach(([key, value]) => {
    if (omit && omit.has(key)) return;
    if (value !== undefined && value !== null && value !== '') {
      const apiKey = resolvedMap[key] || key;
      out[apiKey] = value;
    }
  });

  return out;
};

/**
 * Serializes a plain object into URL query parameters.
 * Handles arrays, nested primitive values, and filters out null/undefined/empty string.
 *
 * @param {Record<string, any>} [params]
 * @returns {string} e.g. "?page=1&status=DRAFT" or ""
 */
export const serializeParams = (params = {}) => {
  if (!params || typeof params !== 'object') return '';
  const queryParams = new URLSearchParams();

  Object.entries(params).forEach(([key, val]) => {
    if (val === undefined || val === null || val === '') return;
    if (Array.isArray(val)) {
      val.forEach((item) => {
        if (item !== undefined && item !== null && item !== '') {
          queryParams.append(key, String(item));
        }
      });
    } else if (typeof val === 'object') {
      Object.entries(val).forEach(([subKey, subVal]) => {
        if (subVal !== undefined && subVal !== null && subVal !== '') {
          queryParams.append(subKey, String(subVal));
        }
      });
    } else {
      queryParams.append(key, String(val));
    }
  });

  const query = queryParams.toString();
  return query ? `?${query}` : '';
};

/**
 * Core authenticated HTTP request dispatcher.
 * Prepends BaseURL, passes through authenticatedFetch (with silent token refresh),
 * and processes responses via handleApiError.
 */
const request = async (urlPath, options = {}) => {
  const fullUrl = urlPath.startsWith('http') ? urlPath : `${BaseURL}${urlPath}`;
  const response = await authenticatedFetch(fullUrl, options);
  return handleApiError(response);
};

export const http = {
  get: (url, { params, headers } = {}) =>
    request(`${url}${serializeParams(params)}`, {
      method: 'GET',
      headers,
    }),

  post: (url, body, { params, headers = {} } = {}) => {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    const resolvedHeaders = isFormData
      ? headers
      : { 'Content-Type': 'application/json', ...headers };

    return request(`${url}${serializeParams(params)}`, {
      method: 'POST',
      headers: resolvedHeaders,
      body: isFormData ? body : JSON.stringify(body ?? {}),
    });
  },

  put: (url, body, { params, headers = {} } = {}) => {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    const resolvedHeaders = isFormData
      ? headers
      : { 'Content-Type': 'application/json', ...headers };

    return request(`${url}${serializeParams(params)}`, {
      method: 'PUT',
      headers: resolvedHeaders,
      body: isFormData ? body : JSON.stringify(body ?? {}),
    });
  },

  patch: (url, body, { params, headers = {} } = {}) => {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    const resolvedHeaders = isFormData
      ? headers
      : { 'Content-Type': 'application/json', ...headers };

    return request(`${url}${serializeParams(params)}`, {
      method: 'PATCH',
      headers: resolvedHeaders,
      body: isFormData ? body : JSON.stringify(body ?? {}),
    });
  },

  delete: (url, { params, headers } = {}) =>
    request(`${url}${serializeParams(params)}`, {
      method: 'DELETE',
      headers,
    }),

  /**
   * Helper for file/blob downloads (PDF, Excel, CSV)
   */
  blob: async (url, { params, headers } = {}) => {
    const fullUrl = url.startsWith('http') ? url : `${BaseURL}${url}`;
    const response = await authenticatedFetch(`${fullUrl}${serializeParams(params)}`, {
      method: 'GET',
      headers,
    });
    if (!response.ok) {
      await handleApiError(response);
    }
    return response.blob();
  },
};

export default http;
