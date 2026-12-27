'use client';

import React from 'react';
import { Card, CardBody, Table, Form, Col, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppBadge from '@/components/ui/AppBadge';
import AppButton from '@/components/ui/AppButton';
import PaginationBar from '@/components/table/PaginationBar';
import TableSearch from '@/components/table/TableSearch';
import { useSubTableState } from '../../hooks/useSubTableState';
import { guideAnchor } from '@/guidance/anchor';

/**
 * Universal Embedded CRUD Table: CrudSubTable
 *
 * Designed for nested/child tables within details pages and multi-table screens.
 * - Namespaced URL state (`${tableKey}_page`, `${tableKey}_page_size`, `${tableKey}_search`)
 *   ensuring multiple sub-tables live on the same page with zero parameter collision and full reload safety.
 * - Auto-managed multi-row selection with "Select All" and bulk action toolbar.
 * - Automatic serial index (`#`) column.
 * - Declarative row action buttons (delete, edit, custom) with tooltips and variants.
 * - In-memory client search with instant multi-field filtering.
 * - Clean empty states with custom messages and call-to-action buttons.
 *
 * @param {object} props
 * @param {string} [props.tableKey] - Unique table identifier for URL namespacing
 * @param {string} [props.title] - Card header title
 * @param {string} [props.titleIcon] - Header icon string
 * @param {Array} [props.data=[]] - Records array
 * @param {number} [props.totalCount] - Optional total count override for header badge
 * @param {Array<object>} props.columns - Column configuration descriptors
 * @param {string} [props.rowKey='id'] - Unique record identifier key
 * @param {boolean} [props.searchable=false] - Whether to render search input
 * @param {string} [props.searchPlaceholder='Search records...'] - Search input placeholder
 * @param {Array<string>} [props.searchKeys=[]] - Record keys to search against
 * @param {boolean} [props.pagination=true] - Whether to paginate rows
 * @param {number} [props.defaultPageSize=10] - Initial page size (default 10)
 * @param {Array<number>} [props.pageSizeOptions=[5, 10, 20, 50, 100]] - Page size choices
 * @param {boolean} [props.showPaginationInfo=true] - Whether to show the 'Showing X to Y of Z records' indicator
 * @param {Function} [props.paginationSummary] - Custom pagination summary render function
 * @param {boolean} [props.serverPagination=false] - Whether data is paginated by the server
 * @param {Function} [props.onPageChange] - Callback invoked when page changes
 * @param {Function} [props.onPageSizeChange] - Callback invoked when page size changes
 * @param {Function} [props.onSearchChange] - Callback invoked when search text changes
 * @param {boolean} [props.syncUrl=true] - Whether to sync pagination and search state to URL
 * @param {boolean} [props.selectable=false] - Whether rows can be checkbox-selected
 * @param {React.ReactNode|Function} [props.bulkActions] - Toolbar rendered when rows are selected
 * @param {React.ReactNode|Function} [props.headerActions] - Action buttons rendered in card header
 * @param {Array<object>} [props.rowActions] - Row-level action buttons
 * @param {boolean} [props.showIndex=true] - Whether to render serial number `#` column
 * @param {string} [props.emptyText='No records found.'] - Message displayed when empty
 * @param {string} [props.emptyIcon='solar:folder-open-broken'] - Icon for empty state
 * @param {object|React.ReactNode} [props.emptyAction] - Action button rendered in empty state ({ label, icon, onClick })
 * @param {string} [props.className='border shadow-none mb-3'] - Card class name
 * @param {object|boolean} [props.colProps={ xl: 12 }] - Bootstrap Col wrapper props, or false to skip Col
 */
export default function CrudSubTable({
  tableKey,
  title,
  titleIcon,
  tableConfig,
  data = [],
  totalCount,
  columns,
  rowKey = 'id',
  searchable = false,
  searchPlaceholder,
  searchKeys,
  pagination = true,
  defaultPageSize,
  pageSizeOptions,
  showPaginationInfo = true,
  paginationSummary,
  serverPagination = false,
  onPageChange,
  onPageSizeChange,
  onSearchChange,
  syncUrl = true,
  selectable = false,
  loading = false,
  bulkActions,
  headerActions,
  rowActions,
  onRowClick = null,
  showIndex = true,
  emptyText = 'No records found.',
  emptyIcon = 'solar:folder-open-broken',
  emptyAction,
  extraFilters,
  className = 'border shadow-none mb-3',
  colProps = { xl: 12 },
  guideId,
}) {
  const resolvedColumns = columns && columns.length > 0 ? columns : (tableConfig?.columns || []);
  const resolvedSearchKeys = searchKeys && searchKeys.length > 0 ? searchKeys : (tableConfig?.searchKeys || []);
  const resolvedSearchPlaceholder = searchPlaceholder || tableConfig?.searchPlaceholder || 'Search records...';
  const resolvedRowActions = React.useMemo(() => {
    const raw = rowActions !== undefined ? rowActions : (tableConfig?.rowActions || []);
    if (!Array.isArray(raw) || raw.length <= 1) return raw;
    return [...raw].sort((a, b) => {
      if (a?.key === 'history' && b?.key !== 'history') return 1;
      if (b?.key === 'history' && a?.key !== 'history') return -1;
      if (a?.key === 'delete' && b?.key !== 'delete') return 1;
      if (b?.key === 'delete' && a?.key !== 'delete') return -1;
      return 0;
    });
  }, [rowActions, tableConfig?.rowActions]);
  const resolvedPagination = pagination !== undefined ? pagination : (tableConfig?.pagination ?? true);
  const resolvedDefaultPageSize = defaultPageSize || tableConfig?.defaultPageSize || 10;
  const resolvedPageSizeOptions = pageSizeOptions || tableConfig?.pageSizeOptions || [5, 10, 20, 50, 100];

  const {
    records,
    filteredData,
    totalRecords,
    totalPages,
    currentPage,
    pageSize,
    startRecord,
    endRecord,
    searchText,
    paginationInfo,
    selectedIds,
    handleToggleRow,
    handleToggleSelectAll,
    isRowSelected,
    allVisibleSelected,
    someVisibleSelected,
    clearSelection,
    handlePageChange,
    handlePageSizeChange,
    handleSearchChange,
  } = useSubTableState({
    tableKey,
    data,
    rowKey,
    defaultPageSize: resolvedDefaultPageSize,
    searchKeys: resolvedSearchKeys,
    pagination: resolvedPagination,
    serverPagination,
    totalCount,
    syncUrl,
    onPageChange,
    onPageSizeChange,
    onSearchChange,
  });

  const displayCount = totalCount !== undefined ? totalCount : (Array.isArray(data) ? data.length : 0);
  const selectedCount = selectedIds.length;

  const cardContent = (
    <Card className={className} {...guideAnchor(guideId)}>
      {/* 1. Header Toolbar */}
      {(title || titleIcon || headerActions || bulkActions || extraFilters || (searchable && (displayCount > 0 || Boolean(searchText)))) && (
        <div className="card-header bg-transparent py-2 border-bottom d-flex align-items-center justify-content-between flex-wrap gap-2">
          {/* Left: Title & Count Badge */}
          <div className="d-flex align-items-center gap-2">
            {titleIcon && <IconifyIcon icon={titleIcon} className="fs-18 text-primary" />}
            {title && <h5 className="fs-14 fw-semibold mb-0 text-body-emphasis">{title}</h5>}
            <AppBadge variant="primary" size="sm">
              {displayCount} {displayCount === 1 ? 'record' : 'records'}
            </AppBadge>
          </div>

          {/* Right Toolbar: Global Search, Extra Filters, Bulk Actions, Header Actions (Create/Add button) */}
          <div className="d-flex align-items-center flex-wrap gap-2 ms-auto">
            {/* Global TableSearch Box */}
            {searchable && (displayCount > 0 || Boolean(searchText)) && (
              <div style={{ width: '220px', height: '32px' }} className="d-flex align-items-center">
                <TableSearch
                  value={searchText}
                  onChange={handleSearchChange}
                  placeholder={resolvedSearchPlaceholder}
                  size="sm"
                  height="32px"
                  width="100%"
                />
              </div>
            )}

            {/* Extra Filters slot (e.g. Status filter dropdown) */}
            {extraFilters}

            {/* Bulk Actions slot (shown when rows are selected) */}
            {selectable && selectedCount > 0 && (
              typeof bulkActions === 'function'
                ? bulkActions({ selectedIds, clearSelection, count: selectedCount })
                : bulkActions
            )}

            {/* Header Actions slot (e.g. Add Button) */}
            {typeof headerActions === 'function'
              ? headerActions({ selectedIds, clearSelection })
              : headerActions}
          </div>
        </div>
      )}

      {/* 2. Card Body: Table */}
      <CardBody className="p-3">
        {loading ? (
          <div className="text-center py-4 text-muted">
            <Spinner size="sm" animation="border" className="me-2" />
            Loading records...
          </div>
        ) : (displayCount > 0 || Boolean(searchText)) ? (
          <div>
            {/* Responsive Table Container */}
            <div className="table-responsive border rounded">
              <Table hover className="table-sm align-middle mb-0">
                <thead className="bg-body-tertiary">
                  <tr>
                    {/* Checkbox Select All Column */}
                    {selectable && (
                      <th style={{ width: '40px' }} className="text-center">
                        <Form.Check
                          type="checkbox"
                          checked={allVisibleSelected}
                          aria-label="Select All"
                          ref={(input) => {
                            if (input) input.indeterminate = someVisibleSelected;
                          }}
                          onChange={handleToggleSelectAll}
                        />
                      </th>
                    )}

                    {/* Serial Number Column */}
                    {showIndex && (
                      <th style={{ width: '50px' }} className="text-center text-muted fs-12">
                        #
                      </th>
                    )}

                    {/* Dynamic Columns */}
                    {resolvedColumns.map((col) => (
                      <th
                        key={col.key}
                        style={col.width ? { width: col.width, ...col.style } : col.style}
                        className={col.headerClassName || (col.align ? `text-${col.align}` : 'text-start')}
                      >
                        {col.label}
                      </th>
                    ))}

                    {/* Row Actions Header */}
                    {resolvedRowActions && resolvedRowActions.length > 0 && (
                      <th style={{ width: '80px' }} className="text-start">
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {records.length > 0 ? (
                    records.map((row, idx) => {
                      const rowId = String(row[rowKey] ?? idx);
                      const isSelected = isRowSelected(rowId);
                      const serialNumber = resolvedPagination ? (currentPage - 1) * pageSize + idx + 1 : idx + 1;

                      return (
                        <tr
                          key={rowId}
                          className={`${isSelected ? 'table-active' : ''} ${onRowClick ? 'cursor-pointer' : ''}`.trim()}
                          onClick={onRowClick ? () => onRowClick(row) : undefined}
                        >
                          {/* Row Checkbox */}
                          {selectable && (
                            <td className="text-center" onClick={(e) => e.stopPropagation()}>
                              <Form.Check
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleToggleRow(rowId)}
                              />
                            </td>
                          )}

                          {/* Row Serial Number */}
                          {showIndex && (
                            <td className="text-center text-muted fs-12">
                              {serialNumber}
                            </td>
                          )}

                          {/* Data Columns */}
                          {resolvedColumns.map((col) => {
                            const val = row[col.key];
                            return (
                              <td
                                key={col.key}
                                className={col.className || (col.align ? `text-${col.align}` : 'text-start')}
                              >
                                {col.render
                                  ? col.render(val, row, idx)
                                  : val !== undefined && val !== null ? String(val) : '—'}
                              </td>
                            );
                          })}

                          {/* Row Action Buttons */}
                          {resolvedRowActions && resolvedRowActions.length > 0 && (
                            <td className="text-start text-nowrap" onClick={(e) => e.stopPropagation()}>
                              <div className="d-flex align-items-center justify-content-start gap-1">
                                {resolvedRowActions.map((action) => {
                                  const isHidden = typeof action.hidden === 'function' ? action.hidden(row) : action.hidden;
                                  if (isHidden) return null;

                                  const isDisabled = typeof action.disabled === 'function' ? action.disabled(row) : action.disabled;
                                  const resolvedVariant = action.variant
                                    ? (String(action.variant).startsWith('soft-')
                                        ? action.variant
                                        : `soft-${action.variant}`)
                                    : 'soft-secondary';

                                  return (
                                    <AppButton
                                      key={action.key}
                                      size="sm"
                                      variant={resolvedVariant}
                                      className="btn-icon p-1"
                                      title={action.label}
                                      disabled={isDisabled}
                                      onClick={() => action.onClick?.(row)}
                                    >
                                      {action.icon && <IconifyIcon icon={action.icon} className="fs-15" />}
                                    </AppButton>
                                  );
                                })}
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan={
                          resolvedColumns.length +
                          (selectable ? 1 : 0) +
                          (showIndex ? 1 : 0) +
                          (resolvedRowActions && resolvedRowActions.length > 0 ? 1 : 0)
                        }
                        className="text-center py-4 text-muted fs-13"
                      >
                        No records match &ldquo;{searchText}&rdquo;
                      </td>
                    </tr>
                  )}
                </tbody>
              </Table>
            </div>

            {/* 3. Default Sub-Table Pagination Footer */}
            {resolvedPagination && (totalRecords > 0 || displayCount > 0) && (
              <div className="mt-3 d-flex align-items-center justify-content-center justify-content-sm-between flex-wrap gap-3 gap-sm-2 crud-sub-table-pagination">
                {/* Left: Standard Page Indicator Badge (Matches SmartTableSection / Normal Tables) */}
                {showPaginationInfo && (
                  typeof paginationSummary === 'function' ? (
                    paginationSummary({
                      start: startRecord,
                      end: endRecord,
                      total: totalRecords,
                      page: currentPage,
                      totalPages,
                      pageSize,
                    })
                  ) : (
                    <div className="bg-body-tertiary border rounded-pill px-3 py-1 text-muted fs-12 d-inline-flex align-items-center gap-1">
                      <span>Page</span>
                      <span className="fw-semibold text-primary font-monospace">{currentPage}</span>
                      <span className="text-muted">of</span>
                      <span className="fw-semibold text-body-emphasis font-monospace">{totalPages}</span>
                    </div>
                  )
                )}

                {/* Right: Standard PaginationBar */}
                <PaginationBar
                  info={paginationInfo}
                  pageSize={pageSize}
                  onPage={handlePageChange}
                  onPageSizeChange={handlePageSizeChange}
                  pageSizeOptions={resolvedPageSizeOptions}
                  compact
                />
              </div>
            )}
          </div>
        ) : (
          /* Empty State */
          <div className="text-center py-4 text-muted">
            <IconifyIcon
              icon={emptyIcon}
              className="fs-32 mb-2 d-block mx-auto text-secondary opacity-50"
            />
            <p className="mb-2 fs-13">{emptyText}</p>
            {emptyAction && (
              typeof emptyAction === 'function' ? (
                emptyAction()
              ) : React.isValidElement(emptyAction) ? (
                emptyAction
              ) : (
                <AppButton
                  size="sm"
                  variant="outline-primary"
                  icon={emptyAction.icon}
                  onClick={emptyAction.onClick}
                >
                  {emptyAction.label}
                </AppButton>
              )
            )}
          </div>
        )}
      </CardBody>
    </Card>
  );

  return colProps ? <Col {...colProps}>{cardContent}</Col> : cardContent;
}
