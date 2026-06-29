'use client'

import { Card, CardBody, CardHeader } from 'react-bootstrap'
import TableView from '@/components/table/TableView'
import TableSearch from '@/components/table/TableSearch'
import PaginationBar from '@/components/table/PaginationBar'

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
}) => {
  return (
    <Card>
      <CardHeader className="py-2 border-bottom">
        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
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

          {onSearchChange && (
            <TableSearch
              value={searchText}
              onChange={onSearchChange}
              placeholder={searchPlaceholder}
              disabled={!company}
              width={searchWidth}
            />
          )}
        </div>
      </CardHeader>

      <CardBody className="p-3">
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
