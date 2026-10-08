'use client';

import React, { useState, useMemo } from 'react';
import { Card, CardHeader, CardBody } from 'react-bootstrap';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import TableView from '@/components/table/TableView';
import TableSearch from '@/components/table/TableSearch';
import PaginationBar from '@/components/table/PaginationBar';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

/**
 * Dual-Engine SubTable Component
 * Supports both Client-Side in-memory array pagination and Server-Side TanStack Query pagination.
 *
 * @param {object} props
 * @param {string} [props.title] - Section title
 * @param {string} [props.icon] - Iconify icon name
 * @param {Array} [props.columns=[]] - Column descriptors
 * @param {Array} [props.data] - In-memory array (Activates Client-Side Engine)
 * @param {Array} [props.queryKey] - Query key for TanStack Query (Activates Server-Side Engine)
 * @param {Function} [props.fetchFn] - Server fetch function (params) => Promise
 * @param {boolean} [props.searchable=true] - Show search bar
 * @param {string} [props.searchPlaceholder='Search records...']
 * @param {number} [props.defaultPageSize=10]
 * @param {React.ReactNode} [props.actions] - Header action buttons/controls
 * @param {Function} [props.onRowClick] - Row click callback
 * @param {string} [props.emptyText='No records found.']
 */
export default function SubTable({
  title,
  icon,
  columns = [],
  data: clientData,
  queryKey,
  fetchFn,
  searchable = true,
  searchPlaceholder = 'Search records...',
  defaultPageSize = 10,
  actions = null,
  onRowClick,
  emptyText = 'No records found.',
  className = '',
}) {
  const isServerEngine = Boolean(queryKey && typeof fetchFn === 'function');

  // Internal pagination & search state
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [searchTerm, setSearchTerm] = useState('');

  // ─── Engine A: Server-Side Query ─────────────────────────────────────────────
  const {
    data: serverResult,
    isLoading: serverLoading,
    error: serverError,
  } = useQuery({
    queryKey: isServerEngine ? [...queryKey, page, pageSize, searchTerm] : ['subtable-disabled'],
    queryFn: () => fetchFn({ page, page_size: pageSize, search: searchTerm }),
    enabled: isServerEngine,
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });

  // ─── Engine B: Client-Side Slicing ───────────────────────────────────────────
  const { clientFilteredData, clientTotal, clientTotalPages } = useMemo(() => {
    if (isServerEngine || !Array.isArray(clientData)) {
      return { clientFilteredData: [], clientTotal: 0, clientTotalPages: 1 };
    }

    let filtered = clientData;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = clientData.filter((row) => {
        return Object.values(row || {}).some((val) => {
          if (val === null || val === undefined) return false;
          return String(val).toLowerCase().includes(term);
        });
      });
    }

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const start = (page - 1) * pageSize;
    const paginated = filtered.slice(start, start + pageSize);

    return {
      clientFilteredData: paginated,
      clientTotal: total,
      clientTotalPages: totalPages,
    };
  }, [isServerEngine, clientData, searchTerm, page, pageSize]);

  // Unified data & pagination resolve
  const displayData = isServerEngine
    ? serverResult?.results || (Array.isArray(serverResult?.data) ? serverResult.data : (Array.isArray(serverResult) ? serverResult : []))
    : clientFilteredData;

  const pagination = isServerEngine
    ? {
        count: serverResult?.count || displayData.length,
        total_pages: serverResult?.total_pages || Math.ceil((serverResult?.count || 1) / pageSize),
        current_page: page,
        page_size: pageSize,
      }
    : {
        count: clientTotal,
        total_pages: clientTotalPages,
        current_page: page,
        page_size: pageSize,
      };

  const loading = isServerEngine ? serverLoading : false;

  return (
    <Card className={`sub-table-card mb-3 ${className}`}>
      {(title || searchable || actions) && (
        <CardHeader className="d-flex flex-wrap align-items-center justify-content-between gap-2 py-2">
          {title && (
            <div className="d-flex align-items-center gap-2">
              {icon && <IconifyIcon icon={icon} className="fs-18 text-primary" />}
              <h5 className="card-title mb-0 fs-14 fw-bold">{title}</h5>
            </div>
          )}

          <div className="d-flex align-items-center gap-2 ms-auto">
            {searchable && (
              <div style={{ minWidth: '220px' }}>
                <TableSearch
                  value={searchTerm}
                  onChange={(val) => {
                    setSearchTerm(val);
                    setPage(1);
                  }}
                  placeholder={searchPlaceholder}
                />
              </div>
            )}
            {actions}
          </div>
        </CardHeader>
      )}

      <CardBody className="p-0">
        <TableView
          columns={columns}
          data={displayData}
          loading={loading}
          onRowClick={onRowClick}
          emptyText={emptyText}
        />
      </CardBody>

      <div className="p-2 border-top">
        <PaginationBar
          pagination={pagination}
          onPageChange={setPage}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setPage(1);
          }}
          disabled={loading}
        />
      </div>
    </Card>
  );
}
