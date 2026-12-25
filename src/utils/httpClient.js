import BaseURL, { ERP_BASE_URL } from '@/components/utils/BaseURL';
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
 * Factory for an authenticated HTTP client bound to a backend service base URL.
 * Uses `authenticatedFetch` (silent JWT refresh) and `handleApiError`.
 *
 * @param {string} baseUrl - Service base URL (e.g. BaseURL for HRM, ERP_BASE_URL for ERP)
 */
export const createHttpClient = (baseUrl) => {
  const resolveUrl = (urlPath) =>
    urlPath.startsWith('http') ? urlPath : `${baseUrl}${urlPath}`;

  const dispatch = async (urlPath, options = {}) => {
    const response = await authenticatedFetch(resolveUrl(urlPath), options);
    return handleApiError(response);
  };

  const withBody = (method) => (url, body, { params, headers = {} } = {}) => {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    const resolvedHeaders = isFormData
      ? headers
      : { 'Content-Type': 'application/json', ...headers };

    return dispatch(`${url}${serializeParams(params)}`, {
      method,
      headers: resolvedHeaders,
      body: isFormData ? body : JSON.stringify(body ?? {}),
    });
  };

  return {
    baseUrl,

    get: (url, { params, headers } = {}) =>
      dispatch(`${url}${serializeParams(params)}`, {
        method: 'GET',
        headers,
      }),

    post: withBody('POST'),
    put: withBody('PUT'),
    patch: withBody('PATCH'),

    delete: (url, { params, headers } = {}) =>
      dispatch(`${url}${serializeParams(params)}`, {
        method: 'DELETE',
        headers,
      }),

    /**
     * Helper for file/blob downloads (PDF, Excel, CSV). Supports GET and POST (with optional JSON body).
     */
    blob: async (url, { method = 'GET', body, params, headers = {} } = {}) => {
      const upperMethod = String(method || 'GET').toUpperCase();
      const hasBody = body !== undefined && upperMethod !== 'GET' && upperMethod !== 'HEAD';
      const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
      const resolvedHeaders = hasBody && !isFormData
        ? { 'Content-Type': 'application/json', ...headers }
        : headers;

      const response = await authenticatedFetch(
        `${resolveUrl(url)}${serializeParams(params)}`,
        {
          method: upperMethod,
          headers: resolvedHeaders,
          ...(hasBody ? { body: isFormData ? body : JSON.stringify(body) } : {}),
        }
      );
      if (!response.ok) {
        await handleApiError(response);
      }
      return response.blob();
    },
  };
};

/** Default HRM HTTP client (targets BaseURL / port 8000). */
export const http = createHttpClient(BaseURL);

/** ERP HTTP client (targets ERP_BASE_URL / port 4000). */
export const erpHttp = createHttpClient(ERP_BASE_URL);

export default http;
