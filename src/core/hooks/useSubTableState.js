'use client';

import { useMemo, useCallback, useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import useUrlFilter from './useUrlFilter';

/**
 * useSubTableState
 *
 * Universal state manager for sub-tables on details pages and multi-table screens.
 * - Namespaces URL search parameters (e.g. `exemptions_page`, `exemptions_page_size`, `exemptions_search`)
 *   to avoid collisions when multiple tables exist on the same page.
 * - Restores page, page size, and search filter immediately from the URL on page reload/navigation.
 * - Non-destructively patches URL (preserves other tables' parameters and active tabs).
 * - Manages multi-row checkbox selection (`selectedIds`, `toggleRow`, `toggleSelectAll`, `clearSelection`).
 * - Slices and filters client-side arrays in-memory.
 *
 * @param {object} options
 * @param {string} [options.tableKey] - Unique table identifier for URL namespacing (e.g. 'exemptions', 'allowances')
 * @param {Array} [options.data=[]] - In-memory array of records
 * @param {string} [options.rowKey='id'] - Unique record key for selection identification
 * @param {number} [options.defaultPage=1] - Initial page number
 * @param {number} [options.defaultPageSize=10] - Initial rows per page
 * @param {Array<string>} [options.searchKeys=[]] - Keys to match during text search
 * @param {boolean} [options.syncUrl=true] - Whether to sync page, size, and search to URL search params
 * @param {boolean} [options.pagination=true] - Whether pagination is active
 * @param {boolean} [options.serverPagination=false] - Whether data is already paginated by the server
 * @param {number} [options.totalCount] - Optional total count override (standard for server-side pagination)
 * @param {Function} [options.onPageChange] - Callback invoked when page changes
 * @param {Function} [options.onPageSizeChange] - Callback invoked when page size changes
 * @param {Function} [options.onSearchChange] - Callback invoked when search term changes
 */
export function useSubTableState({
  tableKey,
  data = [],
  rowKey = 'id',
  defaultPage = 1,
  defaultPageSize = 10,
  searchKeys = [],
  syncUrl = true,
  pagination = true,
  serverPagination = false,
  totalCount,
  onPageChange,
  onPageSizeChange,
  onSearchChange,
} = {}) {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  // 1. Resolve Namespaced Param Keys
  const prefix = tableKey ? `${tableKey}_` : '';
  const pageParamKey = `${prefix}page`;
  const sizeParamKey = `${prefix}page_size`;
  const searchParamKey = `${prefix}search`;

  // 2. Read State from URL or Fallback to Internal Defaults
  const urlPage = searchParams ? searchParams.get(pageParamKey) : null;
  const urlPageSize = searchParams ? searchParams.get(sizeParamKey) : null;
  const urlSearch = searchParams ? searchParams.get(searchParamKey) : null;

  const [localPage, setLocalPage] = useState(defaultPage);
  const [localPageSize, setLocalPageSize] = useState(defaultPageSize);
  const [localSearch, setLocalSearch] = useState('');

  const activePage = syncUrl
    ? (urlPage ? parseInt(urlPage, 10) || defaultPage : defaultPage)
    : localPage;

  const activePageSize = syncUrl
    ? (urlPageSize ? parseInt(urlPageSize, 10) || defaultPageSize : defaultPageSize)
    : localPageSize;

  const activeSearch = syncUrl
    ? (urlSearch !== null ? urlSearch : '')
    : localSearch;

  // 3. Selection State
  const [selectedIds, setSelectedIds] = useState([]);

  // 4. In-Memory Filter on Search
  const filteredData = useMemo(() => {
    const list = Array.isArray(data) ? data : [];
    if (serverPagination) {
      return list;
    }
    if (!activeSearch.trim() || searchKeys.length === 0) {
      return list;
    }
    const q = activeSearch.trim().toLowerCase();
    return list.filter((item) => {
      if (!item) return false;
      return searchKeys.some((k) => {
        const val = item[k];
        return val !== undefined && val !== null && String(val).toLowerCase().includes(q);
      });
    });
  }, [data, activeSearch, searchKeys, serverPagination]);

  // 5. Pagination Calculation (Supports both client-side slicing and server-side paginated payloads)
  const totalRecords = totalCount !== undefined ? totalCount : filteredData.length;
  const totalPages = pagination ? Math.max(1, Math.ceil(totalRecords / activePageSize)) : 1;
  const clampedPage = Math.min(Math.max(1, activePage), totalPages);

  const paginatedData = useMemo(() => {
    if (!pagination || serverPagination) return filteredData;
    const start = (clampedPage - 1) * activePageSize;
    return filteredData.slice(start, start + activePageSize);
  }, [filteredData, clampedPage, activePageSize, pagination, serverPagination]);

  const startRecord = totalRecords === 0 ? 0 : (clampedPage - 1) * activePageSize + 1;
  const endRecord = totalRecords === 0 ? 0 : Math.min(clampedPage * activePageSize, totalRecords);

  // 6. Non-Destructive URL Updating Handlers
  const handlePageChange = useCallback(
    (newPage) => {
      const targetPage = Math.min(Math.max(1, Number(newPage)), totalPages);
      if (syncUrl) {
        patchUrl({ [pageParamKey]: String(targetPage) });
      } else {
        setLocalPage(targetPage);
      }
      onPageChange?.(targetPage);
    },
    [syncUrl, patchUrl, pageParamKey, totalPages, onPageChange]
  );

  const handlePageSizeChange = useCallback(
    (newSize) => {
      const targetSize = Number(newSize);
      if (syncUrl) {
        patchUrl({
          [sizeParamKey]: String(targetSize),
          [pageParamKey]: '1',
        });
      } else {
        setLocalPageSize(targetSize);
        setLocalPage(1);
      }
      onPageSizeChange?.(targetSize);
    },
    [syncUrl, patchUrl, sizeParamKey, pageParamKey, onPageSizeChange]
  );

  const handleSearchChange = useCallback(
    (term) => {
      const cleanTerm = term ? String(term) : '';
      if (syncUrl) {
        patchUrl({
          [searchParamKey]: cleanTerm || undefined,
          [pageParamKey]: '1',
        });
      } else {
        setLocalSearch(cleanTerm);
        setLocalPage(1);
      }
      onSearchChange?.(cleanTerm);
    },
    [syncUrl, patchUrl, searchParamKey, pageParamKey, onSearchChange]
  );

  // 7. Checkbox Selection Handlers
  const handleToggleRow = useCallback(
    (id) => {
      const idStr = String(id);
      setSelectedIds((prev) =>
        prev.includes(idStr) ? prev.filter((x) => x !== idStr) : [...prev, idStr]
      );
    },
    []
  );

  const isRowSelected = useCallback(
    (id) => selectedIds.includes(String(id)),
    [selectedIds]
  );

  const allVisibleSelected = useMemo(() => {
    if (paginatedData.length === 0) return false;
    return paginatedData.every((item) => selectedIds.includes(String(item[rowKey])));
  }, [paginatedData, selectedIds, rowKey]);

  const someVisibleSelected = useMemo(() => {
    return (
      !allVisibleSelected &&
      paginatedData.some((item) => selectedIds.includes(String(item[rowKey])))
    );
  }, [paginatedData, selectedIds, allVisibleSelected, rowKey]);

  const handleToggleSelectAll = useCallback(() => {
    if (allVisibleSelected) {
      const visibleIdSet = new Set(paginatedData.map((item) => String(item[rowKey])));
      setSelectedIds((prev) => prev.filter((id) => !visibleIdSet.has(id)));
    } else {
      const visibleIds = paginatedData.map((item) => String(item[rowKey])).filter(Boolean);
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  }, [allVisibleSelected, paginatedData, rowKey]);

  const clearSelection = useCallback(() => {
    setSelectedIds([]);
  }, []);

  return {
    records: paginatedData,
    filteredData,
    totalRecords,
    totalPages,
    currentPage: clampedPage,
    pageSize: activePageSize,
    startRecord,
    endRecord,
    searchText: activeSearch,
    paginationInfo: {
      currentPage: clampedPage,
      totalPage: totalPages,
      totalRecords,
      previousPage: clampedPage > 1 ? clampedPage - 1 : null,
      nextPage: clampedPage < totalPages ? clampedPage + 1 : null,
      pageSize: activePageSize,
      startRecord,
      endRecord,
    },
    selectedIds,
    setSelectedIds,
    handleToggleRow,
    handleToggleSelectAll,
    isRowSelected,
    allVisibleSelected,
    someVisibleSelected,
    clearSelection,
    handlePageChange,
    handlePageSizeChange,
    handleSearchChange,
  };
}

export default useSubTableState;
