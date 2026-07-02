'use client'

import { useState } from 'react'
import { Card, CardBody, CardHeader, Badge, Collapse } from 'react-bootstrap'
import TableView from '@/components/table/TableView'
import TableSearch from '@/components/table/TableSearch'
import PaginationBar from '@/components/table/PaginationBar'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'

const SmartTableSection = ({
  data = [],
  columns = [],
  actions = [],
  searchPlaceholder = 'Search...',
  pagination = { currentPage: 1, totalPage: 1, totalRecords: 0 },
  tableLoading = false,
  searchText = '',
  onSearchChange,
  pageSize = 20,
  onPageSizeChange = () => {},
  onPageChange = () => {},
  company = '',
  onRowClick = () => {},
  emptyText = 'No records found.',
  selectCompanyText = 'Select a company to load records.',
  searchWidth = 320,
  showSerial = true,
  striped = false,
  bordered = true,
  title = '',
  titleIcon = '',
  titleBadge = null,
  headerActions = null,
  searchActions = null,
  bulkActionsSection = null,
  collapsible = false,
  defaultCollapsed = true,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(collapsible ? defaultCollapsed : false)

  return (
    <Card className="mb-3 border-0 shadow-sm animate__animated animate__fadeIn">
      {title && (
        <CardHeader
          className={`py-2 bg-transparent ${!isCollapsed ? 'border-bottom' : ''} ${collapsible ? 'cursor-pointer select-none' : ''}`}
          onClick={collapsible ? () => setIsCollapsed(!isCollapsed) : undefined}
        >
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
            <span className="fw-semibold d-flex align-items-center gap-2 text-dark">
              {titleIcon && <IconifyIcon icon={titleIcon} className="fs-18 text-primary" />}
              {title}
              {titleBadge !== undefined && titleBadge !== null && (
                <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
                  {titleBadge}
                </Badge>
              )}
            </span>
            <div className="d-flex align-items-center gap-2">
              {headerActions && <div className="d-flex gap-2" onClick={(e) => e.stopPropagation()}>{headerActions}</div>}
              {collapsible && (
                <AppButton
                  variant="soft-secondary"
                  size="sm"
                  className="p-1 border-0 shadow-none d-flex align-items-center justify-content-center"
                  onClick={(e) => {
                    e.stopPropagation()
                    setIsCollapsed(!isCollapsed)
                  }}
                  style={{ width: 24, height: 24 }}
                >
                  <IconifyIcon
                    icon={isCollapsed ? 'solar:alt-arrow-down-linear' : 'solar:alt-arrow-up-linear'}
                    className="fs-16"
                  />
                </AppButton>
              )}
            </div>
          </div>
        </CardHeader>
      )}

      <Collapse in={!isCollapsed}>
        <div>
          <CardHeader className="py-2 border-bottom bg-transparent">
            <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
              <div className="d-flex align-items-center gap-3 flex-wrap">
                <small className="text-muted">
                  {company && (
                    <>
                      Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                      <span className="fw-semibold text-dark">{pagination.totalPage}</span> -{' '}
                      <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record
                      {pagination.totalRecords !== 1 ? 's' : ''}
                    </>
                  )}
                </small>
                {bulkActionsSection}
              </div>

              {onSearchChange && (
                <div className="d-flex align-items-center gap-2">
                  {searchActions}

                  <TableSearch
                    value={searchText}
                    onChange={onSearchChange}
                    placeholder={searchPlaceholder}
                    disabled={!company}
                    width={searchWidth}
                  />
                </div>
              )}
            </div>
          </CardHeader>

          <CardBody className="p-3">
            <div className="w-100 overflow-hidden">
              <TableView
                data={data}
                columns={columns}
                actions={actions}
                loading={tableLoading}
                emptyText={!company ? selectCompanyText : emptyText}
                onRowClick={onRowClick}
                rowClassName="entity-list-row"
                showSerial={showSerial}
                striped={striped}
                bordered={bordered}
              />
            </div>

            {company && !tableLoading && data.length > 0 && (
              <div className="mt-3">
                <PaginationBar
                  info={pagination}
                  onPage={onPageChange}
                  pageSize={pageSize}
                  onPageSizeChange={onPageSizeChange}
                />
              </div>
            )}
          </CardBody>
        </div>
      </Collapse>
    </Card>
  )
}

export default SmartTableSection
