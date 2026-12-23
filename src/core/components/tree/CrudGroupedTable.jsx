'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Card, CardBody, CardHeader, Badge, Collapse } from 'react-bootstrap';
import useUrlFilter from '@/hooks/useUrlFilter';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import TableSearch from '@/components/table/TableSearch';
import TableView from '@/components/table/TableView';
import PaginationBar from '@/components/table/PaginationBar';
import { guideAnchor, subAnchor } from '@/guidance/anchor';
import { scrollTableToTop } from '@/utils/scrollUtils';
import { formatAmount } from '@/utils/numberFormatter';
import { groupRecordsBy, normalizeGroupedSections } from './treeHelpers';

/**
 * Standard Architecture G Collapsible Grouped Table Section.
 *
 * Supersedes legacy `GroupedSmartTableSection.jsx`. Accepts grouped data via:
 * 1. `sections`: `{ [key]: sectionData }` map OR `[{ key, label, rows, count, subtotal, ... }]`
 * 2. Flat `data` + `groupBy` (+ optional `computeSubtotal` powered by `erpMoney`)
 *
 * Each collapsible section renders either a custom `renderGroupBody(group)` /
 * `renderSectionTable(key, rawData, group)` OR a built-in `TableView` using
 * `columns`, `actions`, and automatic group subtotal footer rows.
 */
export default function CrudGroupedTable({
  sections = null,
  data = [],
  groupBy = null,
  labelMap = {},
  getItemCount = null,
  computeSubtotal = null,
  sortGroups = null,
  emptyGroupKey = 'ungrouped',
  emptyGroupLabel = 'Ungrouped',
  renderGroupBody = null,
  renderSectionTable = null,
  renderGroupHeaderExtra = null,
  renderGroupFooter = null,
  subtotalLabel = 'Subtotal',
  columns = [],
  actions = [],
  can = null,
  actionHandlers = null,
  onView = null,
  onEdit = null,
  onDelete = null,
  onHistory = null,
  onClone = null,
  onRowClick = null,
  getRowUrl = null,
  rowLoading = null,
  rowClassName = 'entity-list-row',
  isNavigation = true,
  asDropdown = true,
  showSerial = true,
  striped = false,
  bordered = true,
  title = '',
  label = '',
  titleIcon = 'solar:layers-minimalistic-broken',
  groupIcon = 'solar:layers-minimalistic-broken',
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
  emptyText = 'No records found.',
  emptyAction = null,
  selectCompanyText = 'Select a company to load records.',
  pageTotalComponent = null,
  grandTotalComponent = null,
  defaultCollapsedGroups = false,
  showGroupControls = true,
  hideSubHeader = false,
  viewportLocked = false,
  guideId,
  className = '',
}) {
  const patchUrl = useUrlFilter();
  const sectionRef = useRef(null);

  const groups = useMemo(() => {
    if (sections !== null && sections !== undefined) {
      return normalizeGroupedSections(sections, { labelMap, getItemCount });
    }
    if (groupBy) {
      return groupRecordsBy(data, {
        groupBy,
        labelMap,
        emptyGroupKey,
        emptyGroupLabel,
        computeSubtotal,
        sortGroups,
      });
    }
    return [];
  }, [
    sections,
    data,
    groupBy,
    labelMap,
    getItemCount,
    emptyGroupKey,
    emptyGroupLabel,
    computeSubtotal,
    sortGroups,
  ]);

  const [collapsedSet, setCollapsedSet] = useState(() => {
    if (defaultCollapsedGroups instanceof Set) return new Set(defaultCollapsedGroups);
    if (Array.isArray(defaultCollapsedGroups)) return new Set(defaultCollapsedGroups.map(String));
    return new Set();
  });
  const [allDefaultCollapsed, setAllDefaultCollapsed] = useState(defaultCollapsedGroups === true);

  const isGroupCollapsed = (key) => {
    if (allDefaultCollapsed) return !collapsedSet.has(key);
    return collapsedSet.has(key);
  };

  const toggleGroup = (key) => {
    setCollapsedSet((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const expandAllGroups = () => {
    setAllDefaultCollapsed(false);
    setCollapsedSet(new Set());
  };

  const collapseAllGroups = () => {
    setAllDefaultCollapsed(false);
    setCollapsedSet(new Set(groups.map((g) => g.key)));
  };

  const effectiveLoading = Boolean(tableLoading || loading);
  const companyGates =
    requireCompany === undefined
      ? company !== undefined && company !== '' && company !== null
      : Boolean(requireCompany);
  const needsCompanySelection = companyGates && !company;

  const totalItemsInGroups = useMemo(
    () => groups.reduce((acc, g) => acc + (g.count || 0), 0),
    [groups]
  );

  const displayedRecordCount =
    recordCount ??
    pagination?.totalRecords ??
    pagination?.total_records ??
    pagination?.count ??
    totalItemsInGroups;

  const displayLabel = label || title || 'Grouped Records';

  const allCollapsed = groups.length > 0 && groups.every((g) => isGroupCollapsed(g.key));
  const anyCollapsed = groups.some((g) => isGroupCollapsed(g.key));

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

  const buildDefaultFooterCells = (group) => {
    if (typeof renderGroupFooter === 'function') {
      return renderGroupFooter(group);
    }
    if (!group.subtotal || typeof group.subtotal !== 'object' || columns.length === 0) {
      return null;
    }

    const cells = [];
    if (showSerial) {
      cells.push({ content: '', className: 'fw-semibold bg-light' });
    }

    columns.forEach((col, idx) => {
      const hasVal = Object.prototype.hasOwnProperty.call(group.subtotal, col.key);
      if (idx === 0 && !hasVal) {
        cells.push({
          content: `${subtotalLabel} (${group.label})`,
          className: 'fw-semibold text-body-emphasis bg-light',
        });
      } else if (hasVal) {
        const raw = group.subtotal[col.key];
        const formatted =
          typeof col.formatSubtotal === 'function'
            ? col.formatSubtotal(raw, group)
            : typeof raw === 'number'
            ? formatAmount(raw)
            : raw;
        cells.push({
          content: formatted,
          align: col.align || 'end',
          className: 'fw-semibold font-monospace bg-light',
        });
      } else {
        cells.push({ content: '', className: 'bg-light' });
      }
    });

    if (Array.isArray(actions) && actions.length > 0) {
      cells.push({ content: '', className: 'bg-light' });
    }

    return cells;
  };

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

            <div className="d-flex flex-column flex-sm-row align-items-stretch align-items-sm-center gap-2 w-100 w-sm-auto justify-content-start justify-content-sm-end">
              {viewModeToggle}

              {showGroupControls && groups.length > 1 && !effectiveLoading && !needsCompanySelection && (
                <div className="d-inline-flex align-items-center gap-1 flex-shrink-0">
                  {anyCollapsed && (
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      onClick={expandAllGroups}
                      title="Expand all groups"
                    >
                      <IconifyIcon icon="solar:double-alt-arrow-down-linear" className="me-1" />
                      Expand All
                    </AppButton>
                  )}
                  {!allCollapsed && (
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      onClick={collapseAllGroups}
                      title="Collapse all groups"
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

      <CardBody className={`p-0 ${viewportLocked ? 'smart-table-card-body' : ''}`.trim()}>
        <div className={viewportLocked ? 'smart-table-scroll-container smart-table-grouped-scroll' : ''}>
          {effectiveLoading && (
            <div className="text-center py-5 text-muted" role="status" aria-live="polite">
              <div className="spinner-border spinner-border-sm text-primary me-2" />
              <small className="text-muted">Loading…</small>
            </div>
          )}

          {!effectiveLoading && (needsCompanySelection || groups.length === 0) && (
            <div className="text-center py-5 text-muted">
              <IconifyIcon
                icon={
                  needsCompanySelection
                    ? 'solar:buildings-2-broken'
                    : 'solar:clipboard-remove-broken'
                }
                className="fs-2 mb-2 d-block mx-auto opacity-75"
              />
              <div>{needsCompanySelection ? selectCompanyText : emptyText}</div>
              {!needsCompanySelection && emptyAction && <div className="mt-3">{emptyAction}</div>}
            </div>
          )}

          {!effectiveLoading &&
            !needsCompanySelection &&
            groups.map((group) => {
              const isCollapsed = isGroupCollapsed(group.key);
              const customBody =
                typeof renderGroupBody === 'function'
                  ? renderGroupBody(group)
                  : typeof renderSectionTable === 'function'
                  ? renderSectionTable(group.key, group.rawData, group)
                  : null;

              const headerExtra =
                typeof renderGroupHeaderExtra === 'function'
                  ? renderGroupHeaderExtra(group)
                  : group.badge ?? null;

              return (
                <div
                  key={group.key}
                  className="border-top"
                  data-group-key={group.key}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={!isCollapsed}
                    className="px-3 py-2 bg-light d-flex align-items-center justify-content-between gap-2 flex-wrap"
                    onClick={() => toggleGroup(group.key)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleGroup(group.key);
                      }
                    }}
                    style={{ cursor: 'pointer', userSelect: 'none' }}
                  >
                    <div className="d-flex align-items-center gap-2 min-w-0">
                      <IconifyIcon
                        icon={
                          isCollapsed
                            ? 'solar:alt-arrow-right-bold'
                            : 'solar:alt-arrow-down-bold'
                        }
                        className="text-muted flex-shrink-0"
                        style={{ fontSize: '0.85rem' }}
                      />
                      {(group.icon || groupIcon) && (
                        <IconifyIcon
                          icon={group.icon || groupIcon}
                          className="text-muted flex-shrink-0"
                        />
                      )}
                      <span
                        className="fw-semibold text-body-emphasis text-break"
                        style={{ fontSize: 13 }}
                      >
                        {group.label}
                      </span>
                      <Badge
                        bg="secondary"
                        className="bg-opacity-10 text-secondary fw-normal flex-shrink-0"
                        style={{ fontSize: 12 }}
                      >
                        {group.count} item{group.count !== 1 ? 's' : ''}
                      </Badge>
                    </div>

                    {headerExtra && (
                      <div
                        className="d-flex align-items-center gap-2 flex-shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {headerExtra}
                      </div>
                    )}
                  </div>

                  <Collapse in={!isCollapsed}>
                    <div>
                      {customBody !== null ? (
                        customBody
                      ) : (
                        <div className="p-2 p-sm-3">
                          <TableView
                            data={group.rows}
                            columns={columns}
                            actions={actions}
                            can={can}
                            actionHandlers={actionHandlers}
                            onView={onView}
                            onEdit={onEdit}
                            onDelete={onDelete}
                            onHistory={onHistory}
                            onClone={onClone}
                            onRowClick={onRowClick}
                            getRowUrl={getRowUrl}
                            rowLoading={rowLoading}
                            rowClassName={rowClassName}
                            isNavigation={isNavigation}
                            asDropdown={asDropdown}
                            showSerial={showSerial}
                            striped={striped}
                            bordered={bordered}
                            footerCells={buildDefaultFooterCells(group)}
                            emptyText={emptyText}
                          />
                        </div>
                      )}
                    </div>
                  </Collapse>
                </div>
              );
            })}

          {!effectiveLoading && !needsCompanySelection && pageTotalComponent}
          {!effectiveLoading && !needsCompanySelection && grandTotalComponent}
        </div>

        {pagination && !effectiveLoading && !needsCompanySelection && groups.length > 0 && (
          <div
            className={`px-2 px-sm-3 pb-3 pt-2 d-flex align-items-center justify-content-center justify-content-sm-between flex-wrap gap-3 gap-sm-2 ${
              viewportLocked ? 'smart-table-pagination-row' : ''
            }`.trim()}
            {...subAnchor(guideId, 'pagination')}
          >
            <div className="bg-light border border-light-subtle rounded-pill px-3 py-1 text-muted fs-12 d-inline-flex align-items-center gap-1">
              <span>Page</span>
              <span className="fw-semibold text-primary font-monospace">
                {pagination?.currentPage ?? pagination?.current_page ?? 1}
              </span>
              <span className="text-muted">of</span>
              <span className="fw-semibold text-dark font-monospace">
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
