'use client';

import { useMemo, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useUrlFilter from '@/hooks/useUrlFilter';
import { getDropdownConfig } from '@/config/dropdownRegistry';

/**
 * Universal Hook for CRUD Listing Pages.
 *
 * Eliminates repetitive URL query param parsing, filter extraction, pagination math,
 * and TanStack Query wiring across all ERP listing pages.
 *
 * @param {object} config - Module configuration (e.g. RESIGNATION_CONFIG)
 * @param {object} api - Module API service (e.g. resignationApi)
 * @param {object} [options={}]
 * @param {number} [options.defaultPageSize=20]
 * @param {boolean} [options.autoCompany=true]
 */
export function useCrudList(config, api, options = {}) {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  const defaultPageSize = options.defaultPageSize || 20;

  // 1. Automatic Company Filter Context
  const {
    companies,
    companyId: company,
    loading: companyLoading,
    handleCompanyChange,
  } = useCompanyFilter(async () => {
    if (typeof api?.getUtils === 'function') {
      const res = await api.getUtils({ static: 'true' }).catch(() => null);
      return res?.companies || [];
    }
    return [];
  });

  // 2. Standard URL State (Pagination & Search)
  const pageNo = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = parseInt(searchParams.get('page_size') || String(defaultPageSize), 10);
  const searchText = searchParams.get('search') || '';

  // 3. Dynamic Filter Extraction (Auto-mapped from config.filterKeys)
  const filterValues = useMemo(() => {
    const filters = {};
    const keys = config.filterKeys || [];

    keys.forEach((key) => {
      const reg = getDropdownConfig(key);
      const queryKey = reg?.queryParamKey || key;
      const val = searchParams.get(queryKey) || searchParams.get(key);

      if (val !== undefined && val !== null && val !== '') {
        filters[queryKey] = val;
      }
    });

    return filters;
  }, [config.filterKeys, searchParams]);

  // 4. TanStack Query with zero-flicker cached listing
  const {
    data: listData,
    isLoading: tableLoading,
    error: apiError,
    refetch,
  } = useQuery({
    queryKey: [config.queryKey, 'list', company, pageNo, pageSize, searchText, filterValues],
    queryFn: () => {
      const fetchParams = {
        company_id: company,
        page: pageNo,
        page_size: pageSize,
        search: searchText,
        ...filterValues,
      };
      return api.get(fetchParams);
    },
    enabled: Boolean(company) && !companyLoading,
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });

  const records = listData?.results || (Array.isArray(listData) ? listData : []);
  const pagination = {
    count: listData?.count || records.length,
    total_pages: listData?.total_pages || Math.ceil((listData?.count || 1) / pageSize),
    current_page: pageNo,
    page_size: pageSize,
  };

  // 5. Filter & Pagination Handlers
  const handleFilterChange = useCallback(
    (key, value) => {
      patchUrl({
        [key]: value || undefined,
        page: '1',
      });
    },
    [patchUrl]
  );

  const handleResetFilters = useCallback(() => {
    const resetObj = {
      search: undefined,
      page: '1',
    };
    (config.filterKeys || []).forEach((k) => {
      const reg = getDropdownConfig(k);
      const queryKey = reg?.queryParamKey || k;
      resetObj[queryKey] = undefined;
      resetObj[k] = undefined;
    });
    patchUrl(resetObj);
  }, [config.filterKeys, patchUrl]);

  const onPageChange = useCallback(
    (p) => {
      patchUrl({ page: String(p) });
    },
    [patchUrl]
  );

  const onPageSizeChange = useCallback(
    (size) => {
      patchUrl({
        page_size: String(size),
        page: '1',
      });
    },
    [patchUrl]
  );

  const onSearchChange = useCallback(
    (term) => {
      patchUrl({
        search: term || undefined,
        page: '1',
      });
    },
    [patchUrl]
  );

  // 6. Pre-packaged Prop Bundles for CrudFilterBar & SmartTableSection
  const filterProps = useMemo(
    () => ({
      config,
      company,
      onCompanyChange: handleCompanyChange,
      companyOptions: companies,
      filterValues,
      onFilterChange: handleFilterChange,
      onResetFilters: handleResetFilters,
      utilsApi: api?.getUtils,
    }),
    [config, company, handleCompanyChange, companies, filterValues, handleFilterChange, handleResetFilters, api]
  );

  const tableProps = useMemo(
    () => ({
      data: records,
      pagination,
      tableLoading,
      searchText,
      onSearchChange,
      pageSize,
      onPageSizeChange,
      onPageChange,
      company,
      searchPlaceholder: config.search?.placeholder || 'Search records...',
    }),
    [records, pagination, tableLoading, searchText, onSearchChange, pageSize, onPageSizeChange, onPageChange, company, config.search]
  );

  return {
    // Raw States
    company,
    companies,
    companyLoading,
    records,
    pagination,
    tableLoading,
    apiError,
    refetch,
    filterValues,
    pageNo,
    pageSize,
    searchText,

    // Handlers
    handleCompanyChange,
    handleFilterChange,
    handleResetFilters,
    onPageChange,
    onPageSizeChange,
    onSearchChange,

    // Bundled props for zero boilerplate in JSX
    filterProps,
    tableProps,
  };
}

export default useCrudList;
