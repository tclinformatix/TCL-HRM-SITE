'use client'

import { Card, CardBody, CardHeader, Badge } from 'react-bootstrap'
import TableView from '@/components/table/TableView'
import TableSearch from '@/components/table/TableSearch'
import PaginationBar from '@/components/table/PaginationBar'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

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
}) => {
  return (
    <Card className="mb-3 border-0 shadow-sm animate__animated animate__fadeIn">
      {title && (
        <CardHeader className="py-2 border-bottom bg-transparent">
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
            {headerActions && <div className="d-flex gap-2">{headerActions}</div>}
          </div>
        </CardHeader>
      )}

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
              <TableSearch
                value={searchText}
                onChange={onSearchChange}
                placeholder={searchPlaceholder}
                disabled={!company}
                width={searchWidth}
              />
              {searchActions}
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
    </Card>
  )
}

export default SmartTableSection
