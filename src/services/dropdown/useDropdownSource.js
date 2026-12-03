'use client';

import { useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getDropdownConfig, parseDropdownOptions } from '@/config/dropdownRegistry';

// Assign each module's utilsApi function a stable cache scope ID so static and
// module-filtered dropdown responses never cross-contaminate across modules.
const utilsApiScopes = new WeakMap();
let nextUtilsApiScopeId = 1;

function getUtilsApiScope(utilsApi) {
  if (typeof utilsApi !== 'function') return 'no-api';
  if (typeof utilsApi._scopeKey === 'string' && utilsApi._scopeKey) {
    return utilsApi._scopeKey;
  }
  let scopeId = utilsApiScopes.get(utilsApi);
  if (!scopeId) {
    scopeId = `api-${nextUtilsApiScopeId++}`;
    utilsApiScopes.set(utilsApi, scopeId);
  }
  return scopeId;
}

/**
 * Cached, reactive dropdown data hook powered by TanStack Query.
 *
 * @param {string} type - Key from DROPDOWN_REGISTRY (e.g. 'employee', 'status', 'location')
 * @param {object} options
 * @param {Function} options.utilsApi - The module's utils fetching function (e.g. resignationApi.getUtils)
 * @param {string|number} [options.companyId] - Active company ID
 * @param {Record<string, any>} [options.dependencies] - Dependent values (e.g. { locationId: '12' })
 * @param {string} [options.search] - Server search term
 * @param {boolean} [options.enabled] - Manual toggle to enable/disable query
 * @param {Array} [options.options] - Pre-supplied static options (bypasses fetching if provided)
 */
export function useDropdownSource(type, {
  utilsApi,
  companyId,
  dependencies = {},
  search = '',
  enabled = true,
  options: directOptions = null,
  requiresCompany: requiresCompanyOverride,
} = {}) {
  const config = useMemo(() => getDropdownConfig(type) || {}, [type]);

  const isStatic = Boolean(config.isStatic);
  const requiresCompany =
    requiresCompanyOverride !== undefined
      ? Boolean(requiresCompanyOverride)
      : Boolean(config.requiresCompany);

  // If direct options are provided or defined in config, skip network request
  const effectiveDirectOptions = directOptions || config.options;
  const hasDirectOptions = Array.isArray(effectiveDirectOptions) && effectiveDirectOptions.length > 0;

  // Block fetching until any declared requiredDependencies (e.g. payrollRunId) are populated
  const hasMissingRequiredDependency = useMemo(() => {
    const reqs = config.requiredDependencies;
    if (!Array.isArray(reqs) || reqs.length === 0) return false;
    return reqs.some((depKey) => {
      const val = dependencies?.[depKey];
      return val === undefined || val === null || val === '';
    });
  }, [config.requiredDependencies, dependencies]);

  // Determine if query should execute
  const queryEnabled = Boolean(
    enabled &&
    !hasDirectOptions &&
    typeof utilsApi === 'function' &&
    (!requiresCompany || Boolean(companyId)) &&
    !hasMissingRequiredDependency
  );

  // Prepare query parameters
  const queryParams = useMemo(() => {
    if (!queryEnabled) return null;

    if (isStatic) {
      return { static: 'true' };
    }

    const params = {};
    if (config.apiKey) {
      params[config.apiKey] = 'true';
    }
    if (companyId) {
      params.company_id = companyId;
    }
    if (config.searchParam && search?.trim()) {
      params[config.searchParam] = search.trim();
    }

    // Attach optional dependencies (e.g., locationId -> location_id)
    if (config.optionalDependencies && dependencies) {
      Object.entries(config.optionalDependencies).forEach(([depKey, apiKey]) => {
        const val = dependencies[depKey];
        if (val !== undefined && val !== null && val !== '') {
          params[apiKey] = val;
        }
      });
    }

    return params;
  }, [queryEnabled, isStatic, config, companyId, search, dependencies]);

  const apiScope = useMemo(() => getUtilsApiScope(utilsApi), [utilsApi]);

  // Construct stable TanStack Query cache key scoped by utilsApi
  const queryKey = useMemo(() => {
    if (isStatic) {
      return ['utils', 'static', apiScope, config.responseKey || type];
    }
    return [
      'utils',
      apiScope,
      type,
      companyId || 'no-company',
      dependencies,
      search || '',
    ];
  }, [isStatic, apiScope, config.responseKey, type, companyId, dependencies, search]);

  const {
    data: rawData,
    isLoading: queryLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey,
    queryFn: async () => {
      if (!queryParams || !utilsApi) return null;
      return utilsApi(queryParams);
    },
    enabled: queryEnabled,
    staleTime: isStatic ? Infinity : 60 * 1000,
    gcTime: isStatic ? 24 * 60 * 60 * 1000 : 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  // Extract target pagination metadata from rawData
  const targetData = useMemo(() => {
    if (!rawData) return null;
    if (config.responseKey && rawData[config.responseKey] !== undefined) {
      return rawData[config.responseKey];
    }
    if (config.responseKey && rawData[`${config.responseKey}s`] !== undefined) {
      return rawData[`${config.responseKey}s`];
    }
    if (config.responseKey && config.responseKey.endsWith('s') && rawData[config.responseKey.slice(0, -1)] !== undefined) {
      return rawData[config.responseKey.slice(0, -1)];
    }
    return rawData;
  }, [rawData, config.responseKey]);

  const nextUrl = useMemo(() => {
    return targetData?.next || rawData?.next || null;
  }, [targetData, rawData]);

  const hasMore = useMemo(() => {
    // 1. If next URL is present, there is definitely a next page
    if (nextUrl) return true;

    // 2. If 'next' key exists in the response and is null/empty (DRF standard), there are NO more pages
    const hasNextKey =
      (targetData && typeof targetData === 'object' && 'next' in targetData) ||
      (rawData && typeof rawData === 'object' && 'next' in rawData);

    if (hasNextKey) {
      return false;
    }

    // 3. Fallback only for non-standard APIs that provide count but omit the 'next' property entirely
    if (typeof targetData?.count === 'number' && Array.isArray(targetData?.results)) {
      return targetData.count > targetData.results.length;
    }
    return false;
  }, [nextUrl, targetData, rawData]);

  const totalCount = useMemo(() => {
    if (typeof targetData?.count === 'number') return targetData.count;
    if (typeof rawData?.count === 'number') return rawData.count;
    return null;
  }, [targetData, rawData]);

  // Parse and normalize into [{ value, label, raw }]
  const formattedOptions = useMemo(() => {
    if (hasDirectOptions) {
      return parseDropdownOptions(effectiveDirectOptions, config);
    }
    if (!rawData) return [];
    return parseDropdownOptions(rawData, config);
  }, [hasDirectOptions, effectiveDirectOptions, rawData, config]);

  // Pagination fetcher function compatible with UniversalSearchableDropdown
  const fetchOptions = useCallback(
    async (searchTerm, page, currentNextUrl) => {
      if (!utilsApi) {
        return { results: [], next: null, hasMore: false };
      }

      if (isStatic) {
        return {
          results: formattedOptions,
          next: null,
          hasMore: false,
        };
      }

      const params = {};
      if (config.apiKey) {
        params[config.apiKey] = 'true';
      }
      if (companyId) {
        params.company_id = companyId;
      }
      if (config.optionalDependencies && dependencies) {
        Object.entries(config.optionalDependencies).forEach(([depKey, apiKey]) => {
          const val = dependencies[depKey];
          if (val !== undefined && val !== null && val !== '') {
            params[apiKey] = val;
          }
        });
      }

      // If currentNextUrl is provided as a valid URL string, extract query parameters to preserve exact backend pagination
      const hasValidNextUrl = typeof currentNextUrl === 'string' && currentNextUrl.trim().length > 0;
      if (hasValidNextUrl) {
        try {
          const parsed = new URL(currentNextUrl, 'http://localhost');
          parsed.searchParams.forEach((val, key) => {
            params[key] = val;
          });
        } catch (_) { }
      }

      const searchParamKey = config.searchParam || (config.apiKey ? `${config.apiKey}_search` : 'search');
      if (searchTerm && searchParamKey) {
        params[searchParamKey] = searchTerm.trim();
      }

      const pageParamKey = config.pageParam || (config.apiKey ? `${config.apiKey}s_page` : 'page');
      if (page && pageParamKey && (!hasValidNextUrl || !params[pageParamKey])) {
        params[pageParamKey] = page;
      }

      try {
        const res = await utilsApi(params);
        const parsedResults = parseDropdownOptions(res, config);
        const resTarget = (config.responseKey && res?.[config.responseKey]) || res;
        const newNext = resTarget?.next || res?.next || null;
        let nextHasMore = false;
        if (newNext) {
          nextHasMore = true;
        } else {
          const hasExplicitNextKey =
            (resTarget && typeof resTarget === 'object' && 'next' in resTarget) ||
            (res && typeof res === 'object' && 'next' in res);

          if (!hasExplicitNextKey && typeof resTarget?.count === 'number' && Array.isArray(resTarget?.results)) {
            nextHasMore = resTarget.results.length > 0 && resTarget.count > (page * resTarget.results.length);
          }
        }

        const resCount =
          typeof resTarget?.count === 'number'
            ? resTarget.count
            : typeof res?.count === 'number'
            ? res.count
            : totalCount;

        return {
          results: parsedResults,
          next: newNext,
          hasMore: nextHasMore,
          count: resCount,
          totalCount: resCount,
        };
      } catch (err) {
        console.error(`[useDropdownSource] Error fetching options for ${type}:`, err);
        return {
          results: [],
          next: null,
          hasMore: false,
          count: null,
          totalCount: null,
        };
      }
    },
    [utilsApi, isStatic, config, companyId, dependencies, type, formattedOptions, totalCount]
  );

  return {
    options: formattedOptions,
    rawData,
    hasMore,
    nextUrl,
    totalCount,
    fetchOptions: (!isStatic && !hasDirectOptions && typeof utilsApi === 'function') ? fetchOptions : null,
    isLoading: queryEnabled ? queryLoading : false,
    isFetching,
    error,
    refetch,
    config,
  };
}

export default useDropdownSource;
