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
 * Supports both:
 * - `protocol: 'flag'` (default) — HRM & ERP `MetadataBuilder` `/utils/` endpoints
 *   (`?static=true` or `?<apiKey>=true&<companyParamKey>=X&<searchParam>=Q&<pageParam>=N`).
 * - `protocol: 'lookup'` — ERP System B dedicated `/lookups/<entity>/` and `/dropdown/`
 *   endpoints via `lookupFn` (`{ [companyParamKey]: X, search, page }`).
 *
 * @param {string} type - Key from DROPDOWN_REGISTRY (e.g. 'employee', 'status', 'company')
 * @param {object} options
 */
export function useDropdownSource(type, {
  utilsApi,
  lookupFn,
  protocol: protocolOverride,
  companyId,
  companyParamKey: companyParamKeyOverride,
  dependencies = {},
  extraParams,
  search = '',
  enabled = true,
  options: directOptions = null,
  requiresCompany: requiresCompanyOverride,
  // Per-call MetadataBuilder / registry overrides
  apiKey: apiKeyOverride,
  responseKey: responseKeyOverride,
  searchParam: searchParamOverride,
  pageParam: pageParamOverride,
  valueKey: valueKeyOverride,
  labelKey: labelKeyOverride,
  humanize: humanizeOverride,
  isStatic: isStaticOverride,
  optionalDependencies: optionalDependenciesOverride,
  requiredDependencies: requiredDependenciesOverride,
} = {}) {
  const baseConfig = useMemo(() => getDropdownConfig(type) || {}, [type]);

  const config = useMemo(() => {
    const merged = { ...baseConfig };
    if (apiKeyOverride !== undefined) merged.apiKey = apiKeyOverride;
    if (responseKeyOverride !== undefined) merged.responseKey = responseKeyOverride;
    if (searchParamOverride !== undefined) merged.searchParam = searchParamOverride;
    if (pageParamOverride !== undefined) merged.pageParam = pageParamOverride;
    if (valueKeyOverride !== undefined) merged.valueKey = valueKeyOverride;
    if (labelKeyOverride !== undefined) merged.labelKey = labelKeyOverride;
    if (humanizeOverride !== undefined) {
      merged.humanize = humanizeOverride;
    } else if (typeof labelKeyOverride === 'function' && merged.humanize === undefined) {
      merged.humanize = false;
    }
    if (isStaticOverride !== undefined) merged.isStatic = isStaticOverride;
    if (optionalDependenciesOverride !== undefined) {
      merged.optionalDependencies = optionalDependenciesOverride;
    }
    if (requiredDependenciesOverride !== undefined) {
      merged.requiredDependencies = requiredDependenciesOverride;
    }
    if (!merged.isStatic && !merged.responseKey && merged.apiKey) {
      merged.responseKey = merged.apiKey;
    }
    return merged;
  }, [
    baseConfig,
    apiKeyOverride,
    responseKeyOverride,
    searchParamOverride,
    pageParamOverride,
    valueKeyOverride,
    labelKeyOverride,
    humanizeOverride,
    isStaticOverride,
    optionalDependenciesOverride,
    requiredDependenciesOverride,
  ]);

  const protocol =
    protocolOverride ||
    (typeof lookupFn === 'function' ? 'lookup' : config.protocol || 'flag');
  const isLookupProtocol = protocol === 'lookup';
  const effectiveFetcher = isLookupProtocol ? lookupFn || utilsApi : utilsApi;
  const companyParamKey = companyParamKeyOverride || config.companyParamKey || 'company_id';

  const isStatic = !isLookupProtocol && Boolean(config.isStatic);
  const requiresCompany =
    requiresCompanyOverride !== undefined
      ? Boolean(requiresCompanyOverride)
      : Boolean(config.requiresCompany);

  // If direct options are provided or defined in config, skip network request
  const effectiveDirectOptions = directOptions || config.options;
  const hasDirectOptions = Array.isArray(effectiveDirectOptions) && effectiveDirectOptions.length > 0;

  // Block fetching until any declared requiredDependencies (e.g. payrollRunId, project_code) are populated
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
    typeof effectiveFetcher === 'function' &&
    (!requiresCompany || Boolean(companyId)) &&
    !hasMissingRequiredDependency
  );

  const attachDependencies = useCallback(
    (targetParams) => {
      if (!dependencies || typeof dependencies !== 'object') return;
      if (config.optionalDependencies) {
        Object.entries(config.optionalDependencies).forEach(([depKey, paramKey]) => {
          const val = dependencies[depKey];
          if (val !== undefined && val !== null && val !== '') {
            targetParams[paramKey] = val;
          }
        });
      } else {
        Object.entries(dependencies).forEach(([depKey, val]) => {
          if (val !== undefined && val !== null && val !== '') {
            targetParams[depKey] = val;
          }
        });
      }
    },
    [config.optionalDependencies, dependencies]
  );

  const attachExtraParams = useCallback(
    (targetParams) => {
      if (!extraParams || typeof extraParams !== 'object') return;
      Object.entries(extraParams).forEach(([k, val]) => {
        if (val !== undefined && val !== null && val !== '') {
          targetParams[k] = val;
        }
      });
    },
    [extraParams]
  );

  // Prepare query parameters
  const queryParams = useMemo(() => {
    if (!queryEnabled) return null;

    if (isStatic) {
      return { static: 'true' };
    }

    const params = {};
    if (!isLookupProtocol && config.apiKey) {
      params[config.apiKey] = 'true';
    }
    if (companyId) {
      params[companyParamKey] = companyId;
    }

    const activeSearchParam = isLookupProtocol
      ? config.searchParam || 'search'
      : config.searchParam || (config.apiKey ? `${config.apiKey}_search` : undefined);
    if (activeSearchParam && search?.trim()) {
      params[activeSearchParam] = search.trim();
    }

    attachDependencies(params);
    attachExtraParams(params);

    return params;
  }, [
    queryEnabled,
    isStatic,
    isLookupProtocol,
    config.apiKey,
    config.searchParam,
    companyId,
    companyParamKey,
    search,
    attachDependencies,
    attachExtraParams,
  ]);

  const apiScope = useMemo(() => getUtilsApiScope(effectiveFetcher), [effectiveFetcher]);

  // Construct stable TanStack Query cache key scoped by fetcher & protocol
  const queryKey = useMemo(() => {
    if (isStatic) {
      return ['utils', 'static', apiScope, config.responseKey || type];
    }
    if (isLookupProtocol) {
      return [
        'lookup',
        apiScope,
        type,
        companyParamKey,
        companyId || 'no-company',
        dependencies,
        extraParams || null,
        search || '',
      ];
    }
    return [
      'utils',
      apiScope,
      type,
      config.apiKey || '',
      companyParamKey,
      companyId || 'no-company',
      dependencies,
      extraParams || null,
      search || '',
    ];
  }, [
    isStatic,
    isLookupProtocol,
    apiScope,
    config.responseKey,
    config.apiKey,
    type,
    companyParamKey,
    companyId,
    dependencies,
    extraParams,
    search,
  ]);

  const {
    data: rawData,
    isLoading: queryLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey,
    queryFn: async () => {
      if (!queryParams || !effectiveFetcher) return null;
      return effectiveFetcher(queryParams);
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
      if (!effectiveFetcher) {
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
      if (!isLookupProtocol && config.apiKey) {
        params[config.apiKey] = 'true';
      }
      if (companyId) {
        params[companyParamKey] = companyId;
      }
      attachDependencies(params);
      attachExtraParams(params);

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

      const searchParamKey = isLookupProtocol
        ? config.searchParam || 'search'
        : config.searchParam || (config.apiKey ? `${config.apiKey}_search` : 'search');
      if (searchTerm && searchParamKey) {
        params[searchParamKey] = searchTerm.trim();
      }

      // Smart default page param: MetadataBuilder plural keys (e.g. 'categories') use '<key>_page',
      // while HRM singular keys (e.g. 'employee') keep '<key>s_page'.
      const defaultFlagPageParam = config.apiKey
        ? (config.apiKey.endsWith('s') ? `${config.apiKey}_page` : `${config.apiKey}s_page`)
        : 'page';
      const pageParamKey = isLookupProtocol
        ? config.pageParam || 'page'
        : config.pageParam || defaultFlagPageParam;
      if (page && pageParamKey && (!hasValidNextUrl || !params[pageParamKey])) {
        params[pageParamKey] = page;
      }

      try {
        const res = await effectiveFetcher(params);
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
    [
      effectiveFetcher,
      isStatic,
      isLookupProtocol,
      config,
      companyId,
      companyParamKey,
      attachDependencies,
      attachExtraParams,
      type,
      formattedOptions,
      totalCount,
    ]
  );

  return {
    options: formattedOptions,
    rawData,
    hasMore,
    nextUrl,
    totalCount,
    fetchOptions: (!isStatic && !hasDirectOptions && typeof effectiveFetcher === 'function') ? fetchOptions : null,
    isLoading: queryEnabled ? queryLoading : false,
    isFetching,
    error,
    refetch,
    config,
  };
}

export default useDropdownSource;
