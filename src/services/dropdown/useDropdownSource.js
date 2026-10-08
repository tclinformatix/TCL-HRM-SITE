'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getDropdownConfig, parseDropdownOptions } from '@/config/dropdownRegistry';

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
} = {}) {
  const config = useMemo(() => getDropdownConfig(type) || {}, [type]);

  const isStatic = Boolean(config.isStatic);
  const requiresCompany = Boolean(config.requiresCompany);

  // If direct options are provided, skip network request
  const hasDirectOptions = Array.isArray(directOptions) && directOptions.length > 0;

  // Determine if query should execute
  const queryEnabled = Boolean(
    enabled &&
    !hasDirectOptions &&
    typeof utilsApi === 'function' &&
    (!requiresCompany || Boolean(companyId))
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

  // Construct stable TanStack Query cache key
  const queryKey = useMemo(() => {
    if (isStatic) {
      return ['utils', 'static', config.responseKey || type];
    }
    return [
      'utils',
      type,
      companyId || 'no-company',
      dependencies,
      search || '',
    ];
  }, [isStatic, config.responseKey, type, companyId, dependencies, search]);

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

  // Parse and normalize into [{ value, label, raw }]
  const formattedOptions = useMemo(() => {
    if (hasDirectOptions) {
      return parseDropdownOptions(directOptions, config);
    }
    if (!rawData) return [];
    return parseDropdownOptions(rawData, config);
  }, [hasDirectOptions, directOptions, rawData, config]);

  return {
    options: formattedOptions,
    rawData,
    isLoading: queryEnabled ? queryLoading : false,
    isFetching,
    error,
    refetch,
    config,
  };
}

export default useDropdownSource;
