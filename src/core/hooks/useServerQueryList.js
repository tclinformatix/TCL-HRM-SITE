'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { EMPTY_PAGINATION } from '@/utils/pagination';
import { normalizePaginatedResponse } from '../utils/normalizeErpData';

/**
 * useServerQueryList
 *
 * Canonical `@/core` TanStack Query hook for component-scoped, server-paginated lists
 * (multi-tab detail drawers, modals, and secondary register tables that cannot share
 * single-list URL query params). Replaces legacy `useServerList` with `useQuery` +
 * `keepPreviousData`, debounced search, automatic page-1 resets on query changes,
 * and `SmartTableSection`-compatible `tableProps`.
 *
 * @param {string|Array} queryKey - Base TanStack Query key
 * @param {Function} fetchPage - Async fetcher receiving `{ page, page_size, search, ...params }`
 * @param {object} [options]
 * @param {object} [options.params={}] - Additional server query parameters
 * @param {number} [options.pageSize=20] - Initial rows per page
 * @param {boolean} [options.enabled=true] - Gate query execution
 * @param {number} [options.delay=350] - Search input debounce in ms
 * @param {number} [options.staleTime=30000] - TanStack Query staleTime in ms
 * @param {Function} [options.onError] - Callback invoked once per failed fetch
 */
export function useServerQueryList(
  queryKey,
  fetchPage,
  {
    params = {},
    pageSize: initialPageSize = 20,
    enabled = true,
    delay = 350,
    staleTime = 30 * 1000,
    onError,
  } = {}
) {
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const fetchRef = useRef(fetchPage);
  fetchRef.current = fetchPage;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;
  const lastErrorAtRef = useRef(0);

  const paramsKey = JSON.stringify(params);
  const stableParams = useMemo(() => JSON.parse(paramsKey), [paramsKey]);

  const normalizedKeyStr = JSON.stringify(Array.isArray(queryKey) ? queryKey : [queryKey]);
  const normalizedBaseKey = useMemo(() => JSON.parse(normalizedKeyStr), [normalizedKeyStr]);

  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed === appliedSearch) return undefined;
    if (!trimmed) {
      setAppliedSearch('');
      return undefined;
    }
    const timer = setTimeout(() => setAppliedSearch(trimmed), delay);
    return () => clearTimeout(timer);
  }, [search, appliedSearch, delay]);

  useEffect(() => {
    setPage(1);
  }, [appliedSearch, paramsKey, pageSize]);

  const canQuery = Boolean(enabled && typeof fetchPage === 'function');

  const {
    data,
    isLoading,
    isFetching,
    error,
    errorUpdatedAt,
    refetch,
  } = useQuery({
    queryKey: [...normalizedBaseKey, { page, pageSize, search: appliedSearch, ...stableParams }],
    queryFn: () =>
      fetchRef.current({
        page,
        page_size: pageSize,
        search: appliedSearch,
        ...stableParams,
      }),
    enabled: canQuery,
    placeholderData: keepPreviousData,
    staleTime,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (!error || !errorUpdatedAt || lastErrorAtRef.current === errorUpdatedAt) return;
    lastErrorAtRef.current = errorUpdatedAt;
    onErrorRef.current?.(error);
  }, [error, errorUpdatedAt]);

  const normalized = useMemo(
    () => (data !== undefined ? normalizePaginatedResponse(data, { page, pageSize }) : null),
    [data, page, pageSize]
  );

  const rows = useMemo(() => {
    if (!canQuery || data === undefined) return [];
    if (Array.isArray(data?.results)) return data.results;
    return normalized?.results || [];
  }, [canQuery, data, normalized]);

  const pagination = useMemo(() => {
    if (!normalized) return EMPTY_PAGINATION;
    return {
      currentPage: normalized.currentPage,
      totalPage: normalized.totalPages,
      previousPage: normalized.previous,
      nextPage: normalized.next,
      totalRecords: normalized.count,
    };
  }, [normalized]);

  const handlePageSizeChange = useCallback((nextSize) => {
    setPageSize(nextSize);
    setPage(1);
  }, []);

  const tableProps = useMemo(
    () => ({
      searchText: search,
      onSearchChange: setSearch,
      pageSize,
      onPageSizeChange: handlePageSizeChange,
      onPageChange: setPage,
      tableLoading: canQuery && isFetching,
    }),
    [search, pageSize, handlePageSizeChange, canQuery, isFetching]
  );

  return {
    rows,
    raw: data ?? null,
    pagination,
    loading: canQuery && isLoading,
    isFetching: canQuery && isFetching,
    search,
    setSearch,
    appliedSearch,
    page,
    setPage,
    pageSize,
    setPageSize,
    reload: refetch,
    refetch,
    tableProps,
  };
}

export default useServerQueryList;
