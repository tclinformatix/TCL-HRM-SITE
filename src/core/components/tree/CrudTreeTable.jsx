'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Card, CardBody, CardHeader, Badge } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import useUrlFilter from '@/hooks/useUrlFilter';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import CodeBadge from '@/components/ui/CodeBadge';
import EditButton from '@/components/ui/buttons/EditButton';
import DeleteButton from '@/components/ui/buttons/DeleteButton';
import ViewButton from '@/components/ui/buttons/ViewButton';
import TableSearch from '@/components/table/TableSearch';
import PaginationBar from '@/components/table/PaginationBar';
import { RowActionsDropdown, isActionVisible } from '@/components/table/TableView';
import { guideAnchor, subAnchor } from '@/guidance/anchor';
import { scrollTableToTop } from '@/utils/scrollUtils';
import { DEFAULT_GET_ID, getTreeNodeId, normalizeTreeId } from './treeHelpers';

/**
 * Standard Architecture G Hierarchical Tree Table Section.
 *
 * Supersedes legacy `TreeTableView.jsx`. Matches `SmartTableSection` visual chrome
 * (card header, record count badge, search, pagination, permissions, RowActionsDropdown)
 * while rendering an indented, lazy-expandable tree table with optional Expand/Collapse All,
 * Tree/Flat view-mode toggle slot, and paginated child "Load more" rows.
 *
 * Accepts either a `tree` object returned by `useLazyTree(...)` or explicit props
 * (`data`, `expandedIds`, `loadingIds`, `onToggleExpand`, `onExpandAll`, `onCollapseAll`).
 */
export default function CrudTreeTable({
  tree = null,
  data: propData,
  columns = [],
  actions = [],
  treeKey = 'name',
  indentSize = 24,
  getId = DEFAULT_GET_ID,
  expandedIds: propExpandedIds,
  loadingIds: propLoadingIds,
  onToggleExpand: propOnToggleExpand,
  onExpandAll: propOnExpandAll,
  onCollapseAll: propOnCollapseAll,
  onLoadMoreChildren: propOnLoadMoreChildren,
  expandingAll: propExpandingAll,
  showTreeControls = true,
  renderNodeIcon = null,
  renderLoadMoreRow = null,
  title = '',
  label = '',
  titleIcon = 'solar:hierarchy-broken',
  titleBadge = null,
  recordCount = null,
  headerActions = null,
  searchActions = null,
  viewModeToggle = null,
  searchPlaceholder = 'Search...',
  searchText,
  searchValue,
  onSearchChange,
  searchWidth = 320,
  pagination = null,
  pageSize = 20,
  onPageSizeChange,
  onPageChange,
  tableLoading = false,
  loading = false,
  company,
  requireCompany,
  onRowClick = null,
  getRowUrl = null,
  rowUrl = null,
  getRowHref = null,
  rowHref = null,
  rowLoading = null,
  rowClassName = 'account-tree-row',
  emptyText = 'No records found.',
  emptyAction = null,
  selectCompanyText = 'Select a company to load records.',
  can = null,
  actionHandlers = null,
  onView = null,
  onEdit = null,
  onDelete = null,
  onHistory = null,
  onClone = null,
  isNavigation = true,
  asDropdown = true,
  actionsDropdownIcon = 'solar:menu-dots-bold',
  actionsDropdownVariant = 'light',
  bare = false,
  hideSubHeader = false,
  viewportLocked = false,
  guideId,
  className = '',
}) {
  const router = useRouter();
  const patchUrl = useUrlFilter();
  const sectionRef = useRef(null);
  const [clickedRowId, setClickedRowId] = useState(null);

  // Merge explicit props over `tree` hook defaults
  const rows = propData !== undefined ? propData : tree?.flatRows ?? [];
  const expandedIds = propExpandedIds !== undefined ? propExpandedIds : tree?.expandedIds ?? new Set();
  const loadingIds = propLoadingIds !== undefined ? propLoadingIds : tree?.loadingIds ?? new Set();
  const onToggleExpand = propOnToggleExpand || tree?.toggle || null;
  const onExpandAll = propOnExpandAll !== undefined ? propOnExpandAll : tree?.expandAll || null;
  const onCollapseAll = propOnCollapseAll !== undefined ? propOnCollapseAll : tree?.collapseAll || null;
  const onLoadMoreChildren = propOnLoadMoreChildren || tree?.loadMoreChildren || null;
  const expandingAll = Boolean(propExpandingAll ?? tree?.expandingAll);
  const effectiveLoading = Boolean(tableLoading || loading || tree?.rootsLoading || tree?.searching);

  const resolvedGetRowUrl =
    getRowUrl ||
    getRowHref ||
    (typeof rowUrl === 'function' ? rowUrl : null) ||
    (typeof rowHref === 'function' ? rowHref : null) ||
    (typeof rowUrl === 'string' ? () => rowUrl : null) ||
    (typeof rowHref === 'string' ? () => rowHref : null);

  const normalizedActions = useMemo(() => {
    if (!Array.isArray(actions)) return [];
    const handlers = {
      ...(actionHandlers || {}),
      view:
        onView ||
        actionHandlers?.view ||
        actionHandlers?.onView ||
        (resolvedGetRowUrl ? (r) => router.push(resolvedGetRowUrl(r)) : onRowClick),
      edit: onEdit || actionHandlers?.edit || actionHandlers?.onEdit,
      history: onHistory || actionHandlers?.history || actionHandlers?.onHistory,
      delete: onDelete || actionHandlers?.delete || actionHandlers?.onDelete,
      clone: onClone || actionHandlers?.clone || actionHandlers?.onClone,
    };

    return actions
      .filter(Boolean)
      .map((act) => {
        if (typeof act === 'string') {
          const handler =
            handlers[act] ||
            handlers[`on${act.charAt(0).toUpperCase() + act.slice(1)}`];
          return { key: act, onClick: handler };
        }
        if (act && typeof act === 'object' && !act.onClick) {
          const fallbackHandler =
            handlers[act.key] ||
            handlers[`on${act.key?.charAt(0).toUpperCase() + act.key?.slice(1)}`];
          if (fallbackHandler) {
            return { ...act, onClick: fallbackHandler };
          }
        }
        return act;
      });
  }, [actions, actionHandlers, onView, onEdit, onHistory, onDelete, onClone, resolvedGetRowUrl, onRowClick, router]);

  const hasActions = normalizedActions.length > 0;
  const totalColSpan = columns.length + (hasActions ? 1 : 0);

  const companyGates =
    requireCompany === undefined
      ? company !== undefined && company !== '' && company !== null
      : Boolean(requireCompany);
  const needsCompanySelection = companyGates && !company;

  const dataRowCount = useMemo(
    () => rows.filter((r) => !r?._isLoadMoreRow).length,
    [rows]
  );

  const displayedRecordCount =
    recordCount ??
    pagination?.totalRecords ??
    pagination?.total_records ??
    pagination?.count ??
    dataRowCount;

  const displayLabel = label || title || 'Hierarchy';

  const handlePageChange = (p) => {
    if (onPageChange) onPageChange(p);
    else patchUrl({ page: String(p) });
    scrollTableToTop(sectionRef.current);
  };

  const handlePageSizeChange = (size) => {
    if (onPageSizeChange) onPageSizeChange(size);
    else patchUrl({ page_size: String(size), page: '1' });
    scrollTableToTop(sectionRef.current);
  };

  const isRowInLoadingState = (row, rowId) => {
    if (rowLoading === true) return true;
    if (typeof rowLoading === 'function') return Boolean(rowLoading(row));
    if (rowLoading !== null && rowLoading !== undefined) {
      if (normalizeTreeId(rowLoading) === rowId || rowLoading === row.id) return true;
    }
    return clickedRowId !== null && clickedRowId === rowId;
  };

  const handleRowClick = async (row, rowId, e) => {
    if (!onRowClick || clickedRowId !== null) return;

    const tagName = e.target?.tagName?.toLowerCase();
    if (
      tagName === 'button' ||
      tagName === 'input' ||
      tagName === 'select' ||
      tagName === 'textarea' ||
      tagName === 'a' ||
      e.target?.closest?.('button') ||
      e.target?.closest?.('a') ||
      e.target?.closest?.('.btn') ||
      e.target?.closest?.('.dropdown')
    ) {
      return;
    }

    if (!isNavigation) {
      onRowClick(row, e);
      return;
    }

    const result = onRowClick(row, e);
    if (result instanceof Promise) {
      setClickedRowId(rowId);
      try {
        await result;
      } finally {
        setClickedRowId(null);
      }
    }
  };

  const isIdInSet = (setLike, normId, rawId) => {
    if (!setLike) return false;
    if (setLike instanceof Set) {
      return setLike.has(normId) || (rawId !== undefined && setLike.has(rawId));
    }
    return Boolean(setLike[normId] || (rawId !== undefined && setLike[rawId]));
  };

  const hasExpandedAny =
    expandedIds instanceof Set
      ? expandedIds.size > 0
      : Boolean(expandedIds && Object.values(expandedIds).some(Boolean));

  const tableContent = (
    <div
      className="table-responsive"
      style={{
        minHeight: rows.length > 0 && rows.length <= 3 ? '180px' : undefined,
      }}
    >
      {effectiveLoading ? (
        <div className="text-center py-5 text-muted" role="status" aria-live="polite">
          <div className="spinner-border spinner-border-sm text-primary me-2" />
          <span>Loading hierarchy...</span>
        </div>
      ) : needsCompanySelection || rows.length === 0 ? (
        <div className="text-center py-5 text-muted">
          <IconifyIcon
            icon={needsCompanySelection ? 'solar:buildings-2-broken' : 'solar:folder-open-broken'}
            className="fs-2 mb-2 d-block mx-auto opacity-75"
          />
          <div>{needsCompanySelection ? selectCompanyText : emptyText}</div>
          {!needsCompanySelection && emptyAction && <div className="mt-3">{emptyAction}</div>}
        </div>
      ) : (
        <table className="table align-middle text-nowrap table-hover mb-0">
          <thead>
            <tr>
              {columns.map((col) => {
                const alignClass =
                  col.align === 'end' || col.align === 'right'
                    ? 'text-end'
                    : col.align === 'center'
                    ? 'text-center'
                    : '';
                return (
                  <th
                    key={col.key}
                    className={`${alignClass} ${col.headerClassName || ''}`.trim()}
                    style={{
                      whiteSpace: 'nowrap',
                      fontWeight: 600,
                      fontSize: '0.78rem',
                      letterSpacing: '0.05em',
                      color: '#8a929d',
                      backgroundColor: 'var(--bs-light)',
                      paddingTop: '0.75rem',
                      paddingBottom: '0.75rem',
                      ...(col.width ? { width: col.width } : {}),
                    }}
                  >
                    {col.label}
                  </th>
                );
              })}
              {hasActions && (
                <th
                  className="sticky-action-header text-end pe-3"
                  style={{
                    whiteSpace: 'nowrap',
                    fontWeight: 600,
                    fontSize: '0.78rem',
                    letterSpacing: '0.05em',
                    color: '#8a929d',
                    backgroundColor: 'var(--bs-light)',
                    paddingTop: '0.75rem',
                    paddingBottom: '0.75rem',
                    textAlign: 'end',
                    width: asDropdown ? 72 : '12%',
                    minWidth: asDropdown ? 72 : undefined,
                  }}
                >
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              if (row?._isLoadMoreRow) {
                const level = row._tree?.level ?? row.level ?? 1;
                const indent = level * indentSize;
                const isLoadingMore = Boolean(row._tree?.isLoading || row.pagination?.loading);
                return (
                  <tr key={row.id || `load-more-${index}`} className="tree-load-more-row">
                    <td
                      colSpan={Math.max(1, totalColSpan)}
                      style={{
                        paddingLeft: `${indent + 12}px`,
                        paddingTop: '10px',
                        paddingBottom: '10px',
                      }}
                    >
                      {typeof renderLoadMoreRow === 'function' ? (
                        renderLoadMoreRow(row, () => onLoadMoreChildren?.(row._parentId))
                      ) : (
                        <AppButton
                          variant="soft-primary"
                          size="sm"
                          disabled={isLoadingMore || !onLoadMoreChildren}
                          onClick={(e) => {
                            e.stopPropagation();
                            onLoadMoreChildren?.(row._parentId);
                          }}
                        >
                          {isLoadingMore ? (
                            <>
                              <span
                                className="spinner-border spinner-border-sm me-2"
                                role="status"
                                aria-hidden="true"
                              />
                              Loading more...
                            </>
                          ) : (
                            <>
                              <IconifyIcon icon="solar:alt-arrow-down-linear" className="me-1" />
                              Load more items
                            </>
                          )}
                        </AppButton>
                      )}
                    </td>
                  </tr>
                );
              }

              const rowId = row._tree?.id ?? getTreeNodeId(row, getId) ?? String(index);
              const level = row._tree?.level ?? row.level ?? 0;
              const indent = level * indentSize;
              const hasChildren =
                row._tree?.hasChildren !== undefined
                  ? Boolean(row._tree.hasChildren)
                  : Boolean(row.has_children ?? row.hasChildren);
              const isExpanded =
                row._tree?.isExpanded !== undefined
                  ? Boolean(row._tree.isExpanded)
                  : isIdInSet(expandedIds, rowId, row.id);
              const isNodeLoading =
                row._tree?.isLoading !== undefined
                  ? Boolean(row._tree.isLoading)
                  : isIdInSet(loadingIds, rowId, row.id);
              const isRowLd = isRowInLoadingState(row, rowId);
              const resolvedRowClass =
                typeof rowClassName === 'function' ? rowClassName(row, index) : rowClassName;

              return (
                <tr
                  key={rowId}
                  data-tree-node-id={rowId}
                  data-tree-level={level}
                  className={resolvedRowClass || undefined}
                  style={{
                    cursor: isRowLd ? 'wait' : onRowClick ? 'pointer' : 'default',
                    opacity: isRowLd ? 0.7 : 1,
                    pointerEvents: isRowLd ? 'none' : 'auto',
                    borderLeft:
                      level > 0
                        ? '3px solid var(--bs-info-border-subtle, #b6effb)'
                        : '3px solid transparent',
                  }}
                  onClick={onRowClick && !isRowLd ? (e) => handleRowClick(row, rowId, e) : undefined}
                >
                  {columns.map((col) => {
                    const isTreeCol = col.key === treeKey;
                    const alignClass =
                      col.align === 'end' || col.align === 'right'
                        ? 'text-end'
                        : col.align === 'center'
                        ? 'text-center'
                        : '';
                    const rawVal = col.render ? col.render(row[col.key], row, index) : row[col.key];
                    const content = col.isCode
                      ? rawVal != null && typeof rawVal === 'object' && rawVal.$$typeof
                        ? rawVal
                        : <CodeBadge value={rawVal} />
                      : rawVal;

                    return (
                      <td
                        key={col.key}
                        className={`${alignClass} ${col.cellClassName || col.className || ''}`.trim()}
                        style={{
                          paddingLeft: isTreeCol ? `${indent + 10}px` : undefined,
                          paddingTop: '12px',
                          paddingBottom: '12px',
                        }}
                      >
                        {isTreeCol ? (
                          <div className="d-flex align-items-center">
                            {hasChildren ? (
                              <button
                                type="button"
                                className="btn btn-link btn-sm p-0 me-2 text-decoration-none d-inline-flex align-items-center justify-content-center"
                                aria-expanded={isExpanded}
                                aria-label={isExpanded ? 'Collapse branch' : 'Expand branch'}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleExpand?.(row);
                                }}
                                style={{
                                  width: '22px',
                                  height: '22px',
                                  border: 'none',
                                  background: 'transparent',
                                }}
                                disabled={isNodeLoading || isRowLd}
                              >
                                <IconifyIcon
                                  icon={
                                    isExpanded
                                      ? 'solar:alt-arrow-down-bold'
                                      : 'solar:alt-arrow-right-bold'
                                  }
                                  className="text-muted fs-16"
                                  style={{ opacity: isNodeLoading || isRowLd ? 0.5 : 1 }}
                                />
                              </button>
                            ) : (
                              <span
                                aria-hidden="true"
                                style={{
                                  width: '22px',
                                  display: 'inline-block',
                                  marginRight: '8px',
                                }}
                              />
                            )}

                            <div className="d-flex align-items-center min-w-0">
                              {level > 0 && (
                                <IconifyIcon
                                  icon="solar:arrow-right-broken"
                                  className="text-muted me-1 flex-shrink-0"
                                  style={{ fontSize: '0.8rem', opacity: 0.6 }}
                                />
                              )}
                              {isNodeLoading || isRowLd ? (
                                <span
                                  className="spinner-border spinner-border-sm text-warning me-2 flex-shrink-0"
                                  role="status"
                                  aria-label="Loading children"
                                  style={{
                                    width: '1.1rem',
                                    height: '1.1rem',
                                    borderWidth: '1.5px',
                                  }}
                                />
                              ) : typeof renderNodeIcon === 'function' ? (
                                <span className="me-2 flex-shrink-0 d-inline-flex align-items-center">
                                  {renderNodeIcon(row, { hasChildren, isExpanded, level })}
                                </span>
                              ) : (
                                <IconifyIcon
                                  icon={
                                    hasChildren
                                      ? isExpanded
                                        ? 'solar:folder-open-bold-duotone'
                                        : 'solar:folder-bold-duotone'
                                      : 'solar:document-bold-duotone'
                                  }
                                  className={`me-2 flex-shrink-0 ${
                                    hasChildren ? 'text-warning' : 'text-primary'
                                  }`}
                                  style={{ fontSize: level > 0 ? '1.05rem' : '1.2rem' }}
                                />
                              )}
                              <div className="min-w-0">{content}</div>
                            </div>
                          </div>
                        ) : (
                          content
                        )}
                      </td>
                    );
                  })}

                  {hasActions && (
                    <td
                      className="sticky-action-col text-end pe-3"
                      style={{
                        paddingTop: '6px',
                        paddingBottom: '6px',
                        whiteSpace: 'nowrap',
                        width: asDropdown ? 72 : '12%',
                        minWidth: asDropdown ? 72 : undefined,
                        textAlign: 'end',
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {asDropdown ? (
                        <RowActionsDropdown
                          actions={normalizedActions}
                          record={row}
                          can={can}
                          icon={actionsDropdownIcon}
                          variant={actionsDropdownVariant}
                          rowIndex={index}
                          totalRows={rows.length || 1}
                        />
                      ) : (
                        <div className="d-flex gap-1 align-items-center justify-content-end">
                          {normalizedActions.map((act) => {
                            if (!isActionVisible(act, row, can, normalizedActions)) return null;
                            if (act.key === 'view') {
                              return (
                                <ViewButton
                                  key="view"
                                  onClick={() => act.onClick?.(row)}
                                  title={act.title || 'View Details'}
                                />
                              );
                            }
                            if (act.key === 'edit') {
                              return (
                                <EditButton
                                  key="edit"
                                  onClick={() => act.onClick?.(row)}
                                  title={act.title || 'Edit'}
                                />
                              );
                            }
                            if (act.key === 'delete') {
                              return (
                                <DeleteButton
                                  key="delete"
                                  onClick={() => act.onClick?.(row)}
                                  title={act.title || 'Delete'}
                                />
                              );
                            }
                            return (
                              <AppButton
                                key={act.key}
                                variant={act.variant || 'light'}
                                size="sm"
                                className="d-inline-flex align-items-center justify-content-center"
                                style={{ width: '32px', height: '32px', padding: 0 }}
                                onClick={() => act.onClick?.(row)}
                                title={act.title || act.label}
                                icon={act.icon}
                              />
                            );
                          })}
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );

  if (bare) {
    return (
      <div className={className} {...guideAnchor(guideId)}>
        {tableContent}
      </div>
    );
  }

  return (
    <Card
      ref={sectionRef}
      className={`mb-3 border-0 shadow-sm smart-table-section-animate ${
        viewportLocked ? 'smart-table-viewport-card' : ''
      } ${className}`.trim()}
      {...guideAnchor(guideId)}
    >
      {headerActions && (
        <CardHeader className="py-2 bg-transparent border-bottom">
          <div className="d-flex align-items-center justify-content-end flex-wrap gap-2">
            {headerActions}
          </div>
        </CardHeader>
      )}

      {!hideSubHeader && (
        <CardHeader className="py-2 border-bottom bg-transparent">
          <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
            <div className="d-flex align-items-center gap-2 gap-sm-3 flex-wrap min-w-0">
              <span className="fw-semibold text-body-emphasis fs-14 d-flex align-items-center flex-wrap gap-2 min-w-0">
                {titleIcon && (
                  <IconifyIcon icon={titleIcon} className="fs-18 text-primary flex-shrink-0" />
                )}
                <span className="text-break">{displayLabel}</span>
                <Badge
                  bg="primary"
                  className="badge-soft-primary border border-primary border-opacity-25 fs-12 fw-normal flex-shrink-0"
                >
                  {displayedRecordCount} record{displayedRecordCount !== 1 ? 's' : ''}
                </Badge>
                {titleBadge}
              </span>
            </div>

            <div className="d-flex flex-column flex-sm-row align-items-stretch align-items-sm-center gap-2 w-100 w-sm-auto justify-content-start justify-content-sm-end">
              {viewModeToggle}

              {showTreeControls && (onExpandAll || onCollapseAll) && (
                <div className="d-inline-flex align-items-center gap-1 flex-shrink-0">
                  {onExpandAll && (
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      disabled={needsCompanySelection || effectiveLoading || expandingAll || dataRowCount === 0}
                      onClick={() => onExpandAll()}
                      title="Expand all levels"
                    >
                      <IconifyIcon
                        icon={expandingAll ? 'solar:refresh-broken' : 'solar:double-alt-arrow-down-linear'}
                        className="me-1"
                      />
                      {expandingAll ? 'Expanding...' : 'Expand All'}
                    </AppButton>
                  )}
                  {onCollapseAll && (
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      disabled={needsCompanySelection || effectiveLoading || !hasExpandedAny}
                      onClick={() => onCollapseAll()}
                      title="Collapse all levels"
                    >
                      <IconifyIcon icon="solar:double-alt-arrow-up-linear" className="me-1" />
                      Collapse All
                    </AppButton>
                  )}
                </div>
              )}

              {searchActions}

              {onSearchChange && (
                <TableSearch
                  value={searchText !== undefined ? searchText : searchValue || ''}
                  onChange={onSearchChange}
                  placeholder={searchPlaceholder}
                  disabled={needsCompanySelection}
                  width={searchWidth}
                  {...subAnchor(guideId, 'search')}
                />
              )}
            </div>
          </div>
        </CardHeader>
      )}

      <CardBody className={`p-2 p-sm-3 ${viewportLocked ? 'smart-table-card-body' : ''}`.trim()}>
        <div
          className={`w-100 overflow-hidden ${
            viewportLocked ? 'smart-table-scroll-container' : ''
          }`.trim()}
        >
          {tableContent}
        </div>

        {pagination && !effectiveLoading && !needsCompanySelection && dataRowCount > 0 && (
          <div
            className={`mt-1 pt-1 mt-sm-2 pt-sm-2 d-flex align-items-center justify-content-between flex-wrap flex-sm-nowrap gap-2 ${
              viewportLocked ? 'smart-table-pagination-row' : ''
            }`.trim()}
            {...subAnchor(guideId, 'pagination')}
          >
            <div className="d-none d-sm-inline-flex bg-body-tertiary border rounded-pill px-3 py-1 text-muted fs-12 align-items-center gap-1 flex-shrink-0">
              <span>Page</span>
              <span className="fw-semibold text-primary font-monospace">
                {pagination?.currentPage ?? pagination?.current_page ?? 1}
              </span>
              <span className="text-muted">of</span>
              <span className="fw-semibold text-body font-monospace">
                {pagination?.totalPage ?? pagination?.total_pages ?? 1}
              </span>
            </div>
            <PaginationBar
              info={pagination}
              onPage={handlePageChange}
              pageSize={pageSize}
              onPageSizeChange={handlePageSizeChange}
              disabled={effectiveLoading}
            />
          </div>
        )}
      </CardBody>
    </Card>
  );
}
