import { http, normalizeParams } from '@/utils/httpClient';

/**
 * Creates a standardized CRUD API client backed by `httpClient` (`authenticatedFetch`).
 * Handles parameter normalization (`companyId` -> `company_id`, `pageSize` -> `page_size`,
 * `startDate` -> `start_date`, empty-string stripping), positional/object `.get()` signatures,
 * nested `filters`, and configurable endpoint suffixes.
 *
 * @param {string} basePath - API base route (e.g. '/api/service_payroll/loan')
 * @param {object} [options]
 */
export function createCrudApi(
  basePath,
  {
    listPath = '/fetch/',
    detailPath = '/detail/',
    utilsPath = '/utils/',
    createPath = '/create/',
    updatePath = '/update/',
    deletePath = '/delete/',
    historyPath = '/history/',
    modelHistoryPath = '/model-history/',
    updateMethod = 'patch',
    defaultPageSize,
    includeDelete = true,
    includeUtils = true,
    includeHistory = true,
    omitStatusAll = true,
    paramKeyMap = {},
    transformListParams,
    custom,
  } = {}
) {
  const BASE = String(basePath || '').replace(/\/$/, '');
  const resolvedKeyMap = { company: 'company_id', ...paramKeyMap };

  const resolveListParams = (companyIdOrParams = {}, page = 1, pageSize, search = '', filters = {}) => {
    let rawParams;
    if (typeof companyIdOrParams === 'object' && companyIdOrParams !== null) {
      const { filters: nestedFilters, ...topLevel } = companyIdOrParams;
      rawParams = {
        ...(nestedFilters && typeof nestedFilters === 'object' ? nestedFilters : {}),
        ...topLevel,
      };
    } else {
      rawParams = {
        company_id: companyIdOrParams,
        page,
        page_size: pageSize ?? defaultPageSize,
        search,
        ...(filters && typeof filters === 'object' ? filters : {}),
      };
    }

    if (
      defaultPageSize !== undefined &&
      rawParams.pageSize === undefined &&
      rawParams.page_size === undefined
    ) {
      rawParams.page_size = defaultPageSize;
    }

    if (typeof rawParams.search === 'string') {
      const trimmed = rawParams.search.trim();
      rawParams.search = trimmed || undefined;
    }

    if (omitStatusAll && rawParams.status === 'ALL') {
      delete rawParams.status;
    }

    const normalized = normalizeParams(rawParams, { keyMap: resolvedKeyMap });
    return typeof transformListParams === 'function'
      ? transformListParams(normalized)
      : normalized;
  };

  const api = {
    basePath: BASE,

    get: (companyIdOrParams = {}, page = 1, pageSize, search = '', filters = {}) => {
      const params = resolveListParams(companyIdOrParams, page, pageSize, search, filters);
      return http.get(`${BASE}${listPath}`, { params });
    },

    getById: (id, paramsOrOptions = {}) => {
      const isHttpOptions =
        paramsOrOptions &&
        typeof paramsOrOptions === 'object' &&
        ('params' in paramsOrOptions || 'headers' in paramsOrOptions);

      const resolvedOptions = isHttpOptions
        ? {
            ...paramsOrOptions,
            ...(paramsOrOptions.params
              ? { params: normalizeParams(paramsOrOptions.params, { keyMap: resolvedKeyMap }) }
              : {}),
          }
        : {
            params: normalizeParams(paramsOrOptions, { keyMap: resolvedKeyMap }),
          };

      return http.get(`${BASE}/${id}${detailPath}`, resolvedOptions);
    },

    create: (payload) => http.post(`${BASE}${createPath}`, payload),

    update: (id, payload) => {
      const methodFn = http[String(updateMethod || 'patch').toLowerCase()] || http.patch;
      return methodFn(`${BASE}/${id}${updatePath}`, payload);
    },
  };

  if (includeDelete) {
    api.delete = (id) => http.delete(`${BASE}/${id}${deletePath}`);
  }

  if (includeUtils) {
    api.getUtils = (params = {}) =>
      http.get(`${BASE}${utilsPath}`, {
        params: normalizeParams(params, { keyMap: resolvedKeyMap }),
      });
  }

  if (includeHistory) {
    api.getHistory = (id = null, params = {}) => {
      const hasId = id !== null && id !== undefined && id !== '';
      const url = hasId ? `${BASE}/${id}${historyPath}` : `${BASE}${modelHistoryPath}`;
      const normalized = normalizeParams(params, { keyMap: resolvedKeyMap });
      return Object.keys(normalized).length > 0
        ? http.get(url, { params: normalized })
        : http.get(url);
    };

    api.getModelHistory = (params = {}) =>
      http.get(`${BASE}${modelHistoryPath}`, {
        params: normalizeParams(params, { keyMap: resolvedKeyMap }),
      });
  }

  if (typeof custom === 'function') {
    Object.assign(api, custom({ base: BASE, http, normalizeParams: (p) => normalizeParams(p, { keyMap: resolvedKeyMap }) }));
  } else if (custom && typeof custom === 'object') {
    Object.assign(api, custom);
  }

  return api;
}

export default createCrudApi;
