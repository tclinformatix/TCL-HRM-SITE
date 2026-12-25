import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { normalizePaginatedResponse } from '@/core';

/**
 * Lightweight `@tanstack/react-query` table pagination hook
 * for non-standard ERP workbench tabs (e.g. Revenue Ledger, Schedules, Runs).
 */
export function useErpTableQuery(
  queryKeyPrefix,
  fetcher,
  { params = {}, enabled = true, initialPageSize = 20, onError } = {}
) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [search, setSearch] = useState('');

  const paramsKey = JSON.stringify(params);
  useEffect(() => {
    setPage(1);
  }, [paramsKey, search]);

  const queryKey = useMemo(
    () => [queryKeyPrefix, paramsKey, page, pageSize, search],
    [queryKeyPrefix, paramsKey, page, pageSize, search]
  );

  const query = useQuery({
    queryKey,
    enabled: Boolean(enabled),
    queryFn: async () => {
      try {
        return await fetcher({
          ...JSON.parse(paramsKey),
          page,
          page_size: pageSize,
          ...(search ? { search } : {}),
        });
      } catch (err) {
        onError?.(err);
        throw err;
      }
    },
  });

  const normalized = useMemo(
    () => normalizePaginatedResponse(query.data, pageSize),
    [query.data, pageSize]
  );

  const reload = () => queryClient.invalidateQueries({ queryKey: [queryKeyPrefix] });

  return {
    raw: query.data ?? null,
    rows: normalized.results || [],
    loading: query.isFetching,
    reload,
    pagination: {
      currentPage: normalized.currentPage || page,
      totalPages: normalized.totalPages || 1,
      totalRecords: normalized.count || 0,
      pageSize,
      onPageChange: setPage,
      onPageSizeChange: (next) => {
        setPageSize(next);
        setPage(1);
      },
    },
    tableProps: {
      loading: query.isFetching,
      searchValue: search,
      onSearchChange: setSearch,
    },
  };
}
