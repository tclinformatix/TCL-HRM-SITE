'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { toPositiveInt } from '@/utils/query';
import useUrlFilter from './useUrlFilter';
import { showToast } from '../utils/toast';
import { readEventValue } from '../utils/handleFormError';
import { normalizePaginatedResponse } from '../utils/normalizeErpData';

/**
 * Canonical Arch E Workspace Hub List & URL Filter Hook (`@/core`).
 *
 * Replaces deprecated `useFetchList` + `useModuleFilters` across workspace hub tabs
 * (`CrudWorkspaceHub`) with TanStack Query caching, race-free requests, non-destructive
 * URL pagination/search/filter sync (preserving `tab`, `sub_tab`, `company_id`), and
 * cascading dependent filter resets.
 *
 * @param {object} options
 * @param {Array|string} [options.queryKey='workspace-list'] - Base TanStack Query key
 * @param {Function} [options.queryFn] - Async fetcher `({ page, pageSize, search, filters }) => Promise<any>`
 * @param {boolean} [options.enabled=true] - Gate list query (e.g. `Boolean(companyId)`)
 * @param {string[]} [options.filterKeys=[]] - Custom URL query param filter keys managed by this tab
 * @param {Record<string, string[]>} [options.dependentFilters={}] - Map of parent filter key -> dependent filter keys to clear on change
 * @param {Record<string, string>} [options.defaultValues={}] - Default values for specific filterKeys when absent from URL
 * @param {number} [options.defaultPageSize=10] - Fallback rows per page
 * @param {number} [options.debounceMs=400] - Debounce delay for search URL synchronization
 * @param {boolean} [options.syncUrl=true] - Sync pagination/search/filters with URL query parameters
 * @param {string} [options.errorMessage='Failed to load records.'] - Fallback toast error message
 * @param {Function} [options.onError] - Optional custom error handler
 * @param {Function} [options.mapData] - Optional custom row array extractor `(rawData) => Array`
 * @param {Function} [options.mapPagination] - Optional custom pagination extractor `(rawData, page, pageSize) => object`
 * @param {number} [options.staleTime=30000] - TanStack Query staleTime in ms
 */
export function useWorkspaceList({
  queryKey = 'workspace-list',
  queryFn,
  enabled = true,
  filterKeys = [],
  dependentFilters = {},
  defaultValues = {},
  defaultPageSize = 10,
  debounceMs = 400,
  syncUrl = true,
  errorMessage = 'Failed to load records.',
  onError,
  mapData,
  mapPagination,
  staleTime = 30 * 1000,
} = {}) {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  // Stable serialized keys for memoization
  const filterKeysStr = JSON.stringify(filterKeys);
  const stableFilterKeys = useMemo(() => JSON.parse(filterKeysStr), [filterKeysStr]);

  const defaultValuesStr = JSON.stringify(defaultValues);
  const stableDefaults = useMemo(() => JSON.parse(defaultValuesStr), [defaultValuesStr]);

  const depMapRef = useRef(dependentFilters);
  depMapRef.current = dependentFilters;

  const queryFnRef = useRef(queryFn);
  queryFnRef.current = queryFn;

  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const errorMessageRef = useRef(errorMessage);
  errorMessageRef.current = errorMessage;

  // 1. Local fallback state when syncUrl=false
  const [localPage, setLocalPage] = useState(1);
  const [localPageSize, setLocalPageSize] = useState(defaultPageSize);
  const [localFilters, setLocalFilters] = useState(() => ({ ...stableDefaults }));

  // 2. Debounced search input synced with URL
  const urlSearch = syncUrl ? (searchParams?.get('search') || '') : '';
  const [searchText, setSearchText] = useState(() => urlSearch);
  const lastPatchedSearchRef = useRef(urlSearch);

  useEffect(() => {
    if (!syncUrl) return;
    if (urlSearch !== lastPatchedSearchRef.current) {
      lastPatchedSearchRef.current = urlSearch;
      setSearchText(urlSearch);
    }
  }, [urlSearch, syncUrl]);

  useEffect(() => {
    if (!syncUrl) return;
    const timer = setTimeout(() => {
      const currentUrlSearch = searchParams?.get('search') || '';
      if (searchText !== currentUrlSearch) {
        lastPatchedSearchRef.current = searchText;
        patchUrl({
          search: searchText || '',
          page: '1',
        });
      }
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [searchText, patchUrl, searchParams, syncUrl, debounceMs]);

  const appliedSearch = syncUrl ? urlSearch : searchText;

  // 3. Pagination state
  const page = useMemo(
    () => (syncUrl ? toPositiveInt(searchParams?.get('page'), 1) : localPage),
    [syncUrl, searchParams, localPage]
  );

  const pageSize = useMemo(
    () => (syncUrl ? toPositiveInt(searchParams?.get('page_size'), defaultPageSize) : localPageSize),
    [syncUrl, searchParams, defaultPageSize, localPageSize]
  );

  // 4. Active custom filter values
  const activeFilters = useMemo(() => {
    const out = {};
    stableFilterKeys.forEach((key) => {
      if (syncUrl) {
        const raw = searchParams?.get(key);
        if (raw === 'all') {
          return;
        }
        if (raw !== null && raw !== undefined && raw !== '') {
          out[key] = raw;
        } else if (raw === null && stableDefaults[key] !== undefined && stableDefaults[key] !== '') {
          out[key] = stableDefaults[key];
        }
      } else {
        const val = localFilters[key];
        if (val !== undefined && val !== null && val !== '') {
          out[key] = val;
        }
      }
    });
    if (appliedSearch) {
      out.search = appliedSearch;
    }
    return out;
  }, [stableFilterKeys, syncUrl, searchParams, stableDefaults, localFilters, appliedSearch]);

  const activeFilterCount = useMemo(
    () => stableFilterKeys.filter((key) => Boolean(activeFilters[key])).length,
    [stableFilterKeys, activeFilters]
  );

  // 5. Recursive dependent filter resolution
  const getDescendants = useCallback((parentKey) => {
    const map = depMapRef.current || {};
    const visited = new Set();
    const walk = (k) => {
      const children = map[k] || [];
      children.forEach((child) => {
        if (!visited.has(child)) {
          visited.add(child);
          walk(child);
        }
      });
    };
    walk(parentKey);
    return Array.from(visited);
  }, []);

  // 6. URL / State mutation handlers
  const handleFilterChange = useCallback(
    (key, rawValue) => {
      const val = readEventValue(rawValue);
      const strVal = val === undefined || val === null ? '' : String(val);
      const descendants = getDescendants(key);

      if (!syncUrl) {
        setLocalFilters((prev) => {
          const next = { ...prev, [key]: strVal };
          descendants.forEach((d) => {
            next[d] = '';
          });
          return next;
        });
        setLocalPage(1);
        return;
      }

      const patchedValue = !strVal && stableDefaults[key] !== undefined ? 'all' : strVal;
      const patch = {
        [key]: patchedValue,
        page: '1',
      };
      descendants.forEach((d) => {
        patch[d] = '';
      });
      patchUrl(patch);
    },
    [syncUrl, stableDefaults, getDescendants, patchUrl]
  );

  const handleClearFilters = useCallback(() => {
    setSearchText('');
    lastPatchedSearchRef.current = '';

    if (!syncUrl) {
      setLocalFilters({ ...stableDefaults });
      setLocalPage(1);
      return;
    }

    const patch = {};
    const resetKeys = ['search', 'page'];
    stableFilterKeys.forEach((key) => {
      if (stableDefaults[key] !== undefined) {
        patch[key] = stableDefaults[key];
      } else {
        resetKeys.push(key);
      }
    });
    patchUrl(patch, resetKeys);
  }, [syncUrl, stableDefaults, stableFilterKeys, patchUrl]);

  const handlePageChange = useCallback(
    (nextPage) => {
      const target = toPositiveInt(nextPage, 1);
      if (syncUrl) {
        patchUrl({ page: String(target) });
      } else {
        setLocalPage(target);
      }
    },
    [syncUrl, patchUrl]
  );

  const handlePageSizeChange = useCallback(
    (nextSize) => {
      const target = toPositiveInt(nextSize, defaultPageSize);
      if (syncUrl) {
        patchUrl({ page_size: String(target), page: '1' });
      } else {
        setLocalPageSize(target);
        setLocalPage(1);
      }
    },
    [syncUrl, patchUrl, defaultPageSize]
  );

  // 7. TanStack Query execution
  const normalizedBaseKey = useMemo(
    () => (Array.isArray(queryKey) ? queryKey : [queryKey]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(queryKey)]
  );

  const canQuery = Boolean(enabled && typeof queryFn === 'function');
  const [apiError, setApiError] = useState(null);
  const lastErrorRef = useRef(null);

  const {
    data: rawData,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: [...normalizedBaseKey, page, pageSize, appliedSearch, activeFilters],
    queryFn: () =>
      queryFnRef.current({
        page,
        pageSize,
        search: appliedSearch,
        filters: activeFilters,
      }),
    enabled: canQuery,
    placeholderData: keepPreviousData,
    staleTime,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (!error) {
      lastErrorRef.current = null;
      return;
    }
    if (lastErrorRef.current === error) return;
    lastErrorRef.current = error;

    if (onErrorRef.current) {
      onErrorRef.current(error);
    } else if (error?.status === 404 || error?.status === 500) {
      setApiError(error);
    } else {
      showToast(error?.message || errorMessageRef.current, 'danger');
    }
  }, [error]);

  // 8. Normalized rows & pagination
  const normalized = useMemo(
    () => normalizePaginatedResponse(rawData, { page, pageSize }),
    [rawData, page, pageSize]
  );

  const rows = useMemo(() => {
    if (!canQuery || rawData === undefined) return [];
    if (typeof mapData === 'function') return mapData(rawData);
    return normalized.results;
  }, [canQuery, rawData, mapData, normalized.results]);

  const pagination = useMemo(() => {
    if (typeof mapPagination === 'function' && rawData !== undefined) {
      return mapPagination(rawData, page, pageSize);
    }
    return {
      currentPage: normalized.currentPage,
      totalPage: normalized.totalPages,
      previousPage: normalized.previous,
      nextPage: normalized.next,
      totalRecords: normalized.count,
      count: normalized.count,
      total_pages: normalized.totalPages,
      current_page: normalized.currentPage,
      page_size: pageSize,
      previous: normalized.previous,
      next: normalized.next,
    };
  }, [mapPagination, rawData, page, pageSize, normalized]);

  return {
    rows,
    rawData,
    pagination,
    loading: canQuery ? isLoading : false,
    isFetching,
    error,
    apiError,
    setApiError,
    refetch,
    reload: refetch,
    page,
    pageNo: page,
    pageSize,
    searchText,
    setSearchText,
    appliedSearch,
    activeFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters,
    handlePageChange,
    handlePageSizeChange,
    patchUrl,
  };
}

export default useWorkspaceList;
