'use client'

import React, { useState, useRef } from 'react'
import { Card, CardBody, CardHeader, Badge, Collapse } from 'react-bootstrap'
import { usePathname } from 'next/navigation'
import useUrlFilter from '@/hooks/useUrlFilter'
import TableView from '@/components/table/TableView'
import TableSearch from '@/components/table/TableSearch'
import { guideAnchor, subAnchor } from '@/guidance/anchor'
import PaginationBar from '@/components/table/PaginationBar'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import { MENU_ITEMS } from '@/assets/data/menu-items'

import { scrollTableToTop } from '@/utils/scrollUtils'

const findMenuItemByUrl = (items, path) => {
  if (!items || !path) return null
  const cleanPath = path.replace(/\/$/, '')

  // Try exact match first
  for (const item of items) {
    if (item.url && item.url.replace(/\/$/, '') === cleanPath) {
      return item
    }
    if (item.children) {
      const found = findMenuItemByUrl(item.children, path)
      if (found) return found
    }
  }

  // Try prefix match (only if cleanPath starts with item.url and item.url is longer than just a single segment)
  for (const item of items) {
    if (item.url) {
      const itemPath = item.url.replace(/\/$/, '')
      if (itemPath && itemPath !== '/' && cleanPath.startsWith(itemPath)) {
        return item
      }
    }
    if (item.children) {
      const found = findMenuItemByUrl(item.children, path)
      if (found) return found
    }
  }

  return null
}

const SmartTableSection = ({
  data = [],
  columns = [],
  actions = [],
  searchPlaceholder = 'Search...',
  pagination,
  tableLoading = false,
  searchText,
  searchValue,
  onSearchChange,
  pageSize = 20,
  onPageSizeChange,
  onPageChange,
  company,
  requireCompany,
  onRowClick = null,
  getRowUrl = null,
  rowUrl = null,
  getRowHref = null,
  rowHref = null,
  rowLoading = null,
  rowClassName = 'entity-list-row',
  emptyText = 'No records found.',
  emptyAction = null,
  selectCompanyText = 'Select a company to load records.',
  searchWidth = 320,
  showSerial = true,
  striped = false,
  bordered = true,
  footerCells = null,
  title = '',
  label = '',
  titleIcon = '',
  titleBadge,
  recordCount = null,
  headerActions = null,
  searchActions = null,
  bulkActionsSection = null,
  collapsible = false,
  defaultCollapsed = true,
  hideSubHeader = false,
  can = null, // ← pass can object for standard permission checking
  actionHandlers = null,
  onView = null,
  onEdit = null,
  onDelete = null,
  onHistory = null,
  onClone = null,
  isNavigation = true,
  asDropdown = true,
  actionsDropdownIcon,
  actionsDropdownVariant,
  className = '',
  guideId, // page-guide anchors: <guideId>, .search, .pagination (src/guidance/anchor.js)
  viewportLocked = false,
  showRowSpinner = true,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(collapsible ? defaultCollapsed : false)
  const pathname = usePathname()

  const resolvedGetRowUrl =
    getRowUrl ||
    getRowHref ||
    (typeof rowUrl === 'function' ? rowUrl : null) ||
    (typeof rowHref === 'function' ? rowHref : null) ||
    (typeof rowUrl === 'string' ? () => rowUrl : null) ||
    (typeof rowHref === 'string' ? () => rowHref : null)
  const patchUrl = useUrlFilter()
  const sectionRef = useRef(null)

  const handlePageChange = (p) => {
    // 1. First trigger page change
    if (onPageChange) {
      onPageChange(p)
    } else {
      patchUrl({ page: String(p) })
    }

    // 2. Then reliably scroll up to the top across all potential containers
    scrollTableToTop(sectionRef.current)
  }

  const handlePageSizeChange = (size) => {
    if (onPageSizeChange) {
      onPageSizeChange(size)
    } else {
      patchUrl({
        page_size: String(size),
        page: '1',
      })
    }
    scrollTableToTop(sectionRef.current)
  }

  const defaultLabel = (() => {
    // 1. Try to find the label from MENU_ITEMS matching the current pathname
    const menuItem = findMenuItemByUrl(MENU_ITEMS, pathname)
    if (menuItem && menuItem.label) {
      const labelText = menuItem.label
      if (labelText.endsWith('List') || labelText.endsWith('Management')) {
        return labelText
      }
      return `${labelText} List`
    }

    // 2. Fallback to parsing pathname segments
    if (!pathname) return 'Records'
    const segments = pathname.split('/').filter((seg) => {
      if (!seg) return false
      if (/^[0-9a-fA-F-]{8,}$/.test(seg)) return false
      if (/^\d+$/.test(seg)) return false
      if (seg.includes('[') || seg.includes(']')) return false
      return true
    })

    if (segments.length === 0) return 'Records'

    let lastSegment = segments[segments.length - 1]
    if (['details', 'view', 'edit', 'components', 'list'].includes(lastSegment.toLowerCase()) && segments.length > 1) {
      lastSegment = segments[segments.length - 2]
    }

    const formatted = lastSegment
      .replace(/[-_]/g, ' ')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/\b\w/g, (c) => c.toUpperCase())

    if (formatted.endsWith('List') || formatted.endsWith('Management')) {
      return formatted
    }
    return `${formatted} List`
  })()

  const displayLabel = label || title || defaultLabel
  const displayedRecordCount = recordCount ?? pagination?.totalRecords ?? pagination?.count ?? data.length

  // The top header only takes over as the collapsible control when there are
  // headerActions to show alongside the arrow. Otherwise the sub-header row
  // (title/search) becomes the collapsible control.
  const topHeaderIsCollapsible = collapsible && !!headerActions
  const subHeaderIsCollapsible = collapsible && !headerActions

  const toggleCollapsed = () => setIsCollapsed((prev) => !prev)

  const arrowButton = (
    <AppButton
      variant="soft-secondary"
      size="sm"
      className="p-1 border-0 shadow-none d-flex align-items-center justify-content-center"
      onClick={(e) => {
        e.stopPropagation()
        toggleCollapsed()
      }}
      style={{
        width: 24,
        height: 24,
      }}
    >
      <IconifyIcon
        icon={isCollapsed ? 'solar:alt-arrow-down-linear' : 'solar:alt-arrow-up-linear'}
        className="fs-16"
      />
    </AppButton>
  )

  const titleBlock = (
    <span className="fw-semibold text-body-emphasis fs-14 d-flex align-items-center flex-wrap gap-2 min-w-0">
      {titleIcon && <IconifyIcon icon={titleIcon} className="fs-18 text-primary flex-shrink-0" />}
      <span className="text-break">{displayLabel}</span>
      <Badge bg="primary" className="badge-soft-primary border border-primary border-opacity-25 fs-12 fw-normal flex-shrink-0">{displayedRecordCount} record{displayedRecordCount !== 1 ? 's' : ''}</Badge>
      {titleBadge}
    </span>
  )

  // Passing `company` IS the declaration that the list depends on a selection —
  // 103 callers pass it together with a `selectCompanyText`, and only one of
  // them also passed `requireCompany`, so in every other place the guidance was
  // dead and an unselected filter reported "No records found." instead of
  // saying what to do. Callers that never mention `company` are unaffected.
  const companyGates = requireCompany === undefined
    ? (company !== undefined && company !== '' && company !== null)
    : Boolean(requireCompany)
  const isCompanyReady = companyGates ? Boolean(company) : true

  const subHeader = !hideSubHeader && (
    <CardHeader
      className={`py-2 border-bottom bg-transparent ${subHeaderIsCollapsible ? 'cursor-pointer select-none' : ''}`}
      onClick={subHeaderIsCollapsible ? toggleCollapsed : undefined}
    >
      <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
        <div className="d-flex align-items-center gap-2 gap-sm-3 flex-wrap min-w-0">
          {subHeaderIsCollapsible && arrowButton}
          {titleBlock}
          {bulkActionsSection}
        </div>

        {!(subHeaderIsCollapsible && isCollapsed) && (
          <div
            className="d-flex flex-column flex-sm-row align-items-stretch align-items-sm-center gap-2 w-100 w-sm-auto justify-content-start justify-content-sm-end"
            onClick={subHeaderIsCollapsible ? (event) => event.stopPropagation() : undefined}
          >
            {searchActions}

            {onSearchChange && (
              <TableSearch
                value={searchText !== undefined ? searchText : (searchValue || '')}
                onChange={onSearchChange}
                placeholder={searchPlaceholder}
                disabled={companyGates && !company}
                width={searchWidth}
                {...subAnchor(guideId, 'search')}
              />
            )}
            
          </div>
        )}
      </div>
    </CardHeader>
  )

  const cardBody = (
    <CardBody className={`p-2 p-sm-3 ${viewportLocked ? 'smart-table-card-body' : ''}`.trim()}>
      <div className={`w-100 overflow-hidden ${viewportLocked ? 'smart-table-scroll-container' : ''}`.trim()}>
        <TableView
          data={data}
          columns={columns}
          actions={actions}
          loading={tableLoading}
          emptyText={companyGates && !company ? selectCompanyText : emptyText}
          emptyAction={emptyAction}
          onRowClick={onRowClick}
          getRowUrl={resolvedGetRowUrl}
          rowLoading={rowLoading}
          rowClassName={rowClassName}
          srStartsFrom={pagination ? (Number(pagination.currentPage ?? pagination.current_page ?? 1) - 1) * Number(pageSize || 0) : 0}
          showSerial={showSerial}
          showRowSpinner={showRowSpinner}
          striped={striped}
          bordered={bordered}
          footerCells={footerCells}
          can={can}
          actionHandlers={actionHandlers}
          onView={onView}
          onEdit={onEdit}
          onDelete={onDelete}
          onHistory={onHistory}
          onClone={onClone}
          isNavigation={isNavigation}
          asDropdown={asDropdown}
          actionsDropdownIcon={actionsDropdownIcon}
          actionsDropdownVariant={actionsDropdownVariant}
        />
      </div>

      {pagination && !tableLoading && data.length > 0 && (
        <div className={`mt-1 pt-1 mt-sm-2 pt-sm-2 d-flex align-items-center justify-content-between flex-wrap flex-sm-nowrap gap-2 ${viewportLocked ? 'smart-table-pagination-row' : ''}`.trim()} {...subAnchor(guideId, 'pagination')}>
          <div className="d-none d-sm-inline-flex bg-body-tertiary border rounded-pill px-3 py-1 text-muted fs-12 align-items-center gap-1 flex-shrink-0">
            <span>Page</span>
            <span className="fw-semibold text-primary font-monospace">{pagination?.currentPage ?? pagination?.current_page ?? 1}</span>
            <span className="text-muted">of</span>
            <span className="fw-semibold text-body font-monospace">{pagination?.totalPage ?? pagination?.total_pages ?? 1}</span>
          </div>
          <PaginationBar
            info={pagination}
            onPage={handlePageChange}
            pageSize={pageSize}
            onPageSizeChange={handlePageSizeChange}
          />
        </div>
      )}
    </CardBody>
  )

  return (
    <Card ref={sectionRef} className={`mb-3 border-0 shadow-sm smart-table-section-animate ${viewportLocked ? 'smart-table-viewport-card' : ''} ${className}`.trim()} {...guideAnchor(guideId)}>
      {headerActions && (
        <CardHeader
          className={`py-2 bg-transparent ${!isCollapsed ? 'border-bottom' : ''} ${topHeaderIsCollapsible ? 'cursor-pointer select-none' : ''}`}
          onClick={topHeaderIsCollapsible ? toggleCollapsed : undefined}
        >
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
            <div className="d-flex align-items-center gap-2">
              {topHeaderIsCollapsible && isCollapsed && titleBlock}
            </div>
            <div className="d-flex align-items-center flex-wrap gap-2">
              <div className="d-flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>{headerActions}</div>
              {topHeaderIsCollapsible && arrowButton}
            </div>
          </div>
        </CardHeader>
      )}

      {!collapsible ? (
        <>
          {subHeader}
          {cardBody}
        </>
      ) : subHeaderIsCollapsible ? (
        <>
          {subHeader}
          <Collapse in={!isCollapsed}>
            <div>{cardBody}</div>
          </Collapse>
        </>
      ) : (
        <Collapse in={!isCollapsed}>
          <div>
            {subHeader}
            {cardBody}
          </div>
        </Collapse>
      )}
    </Card>
  )
}

export default SmartTableSection
