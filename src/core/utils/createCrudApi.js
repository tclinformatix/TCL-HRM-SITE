import { http, erpHttp, normalizeParams } from '@/utils/httpClient';

/**
 * Creates a standardized CRUD API client backed by `httpClient` (`authenticatedFetch`).
 * Supports both HRM (`http`, default) and ERP (`client: erpHttp` or `service: 'erp'`).
 * Handles parameter normalization (`companyId` -> `companyParamKey`, `pageSize` -> `page_size`,
 * `startDate` -> `start_date`, empty-string stripping), positional/object `.get()` signatures,
 * nested `filters`, and configurable endpoint suffixes.
 *
 * @param {string} basePath - API base route (e.g. '/api/service_payroll/loan' or '/api/inventory-management/item')
 * @param {object} [options]
 */
export function createCrudApi(
  basePath,
  {
    client,
    service = 'hrm',
    companyParamKey = 'company_id',
    listPath = '/fetch/',
    detailPath = '/detail/',
    utilsPath = '/utils/',
    utilsUrl,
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
  const resolvedClient = client || (service === 'erp' ? erpHttp : http);
  const BASE = String(basePath || '').replace(/\/$/, '');
  const resolvedKeyMap = {
    company: companyParamKey,
    companyId: companyParamKey,
    company_id: companyParamKey,
    ...paramKeyMap,
  };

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
        [companyParamKey]: companyIdOrParams,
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
    client: resolvedClient,

    get: (companyIdOrParams = {}, page = 1, pageSize, search = '', filters = {}) => {
      const params = resolveListParams(companyIdOrParams, page, pageSize, search, filters);
      return resolvedClient.get(`${BASE}${listPath}`, { params });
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

      return resolvedClient.get(`${BASE}/${id}${detailPath}`, resolvedOptions);
    },

    create: (payload) => resolvedClient.post(`${BASE}${createPath}`, payload),

    update: (id, payload) => {
      const methodFn = resolvedClient[String(updateMethod || 'patch').toLowerCase()] || resolvedClient.patch;
      return methodFn(`${BASE}/${id}${updatePath}`, payload);
    },
  };

  if (includeDelete) {
    api.delete = (id) => resolvedClient.delete(`${BASE}/${id}${deletePath}`);
  }

  if (includeUtils) {
    const resolvedUtilsUrl = utilsUrl || `${BASE}${utilsPath}`;
    const getUtils = (params = {}) =>
      resolvedClient.get(resolvedUtilsUrl, {
        params: normalizeParams(params, { keyMap: resolvedKeyMap }),
      });
    getUtils._scopeKey = `${resolvedClient.baseUrl || ''}${resolvedUtilsUrl}`;
    api.getUtils = getUtils;
  }

  if (includeHistory) {
    api.getHistory = (id = null, params = {}) => {
      const hasId = id !== null && id !== undefined && id !== '';
      const url = hasId ? `${BASE}/${id}${historyPath}` : `${BASE}${modelHistoryPath}`;
      const normalized = normalizeParams(params, { keyMap: resolvedKeyMap });
      return Object.keys(normalized).length > 0
        ? resolvedClient.get(url, { params: normalized })
        : resolvedClient.get(url);
    };

    api.getModelHistory = (params = {}) =>
      resolvedClient.get(`${BASE}${modelHistoryPath}`, {
        params: normalizeParams(params, { keyMap: resolvedKeyMap }),
      });
  }

  if (typeof custom === 'function') {
    Object.assign(
      api,
      custom({
        base: BASE,
        http: resolvedClient,
        normalizeParams: (p) => normalizeParams(p, { keyMap: resolvedKeyMap }),
      })
    );
  } else if (custom && typeof custom === 'object') {
    Object.assign(api, custom);
  }

  return api;
}

export default createCrudApi;
