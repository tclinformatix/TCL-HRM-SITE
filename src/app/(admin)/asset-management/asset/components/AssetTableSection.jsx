'use client'

import { Card, CardBody, CardHeader } from 'react-bootstrap'
import TableView from '@/components/TableView'
import PaginationBar from '@/components/PaginationBar'

const AssetTableSection = ({
  data = [],
  columns = [],
  actions = [],
  pagination = { currentPage: 1, totalPage: 1, totalRecords: 0 },
  tableLoading = false,
  pageSize = 20,
  onPageSizeChange = () => {},
  onPageChange = () => {},
  company = '',
  onRowClick = () => {},
  rowClassName = null,
}) => {
  return (
    <Card>
      <CardHeader className="py-2 border-bottom">
        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
          <small className="text-muted">
            {company && !tableLoading && (
              <>
                Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                <span className="fw-semibold text-dark">{pagination.totalPage}</span> -{' '}
                <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record
                {pagination.totalRecords !== 1 ? 's' : ''}
              </>
            )}
          </small>
        </div>
      </CardHeader>

      <CardBody className="p-3">
        <TableView
          data={data}
          columns={columns}
          actions={actions}
          loading={tableLoading}
          emptyText={!company ? 'Select a company to load assets.' : 'No assets found. Create the first one.'}
          onRowClick={onRowClick}
          rowClassName={rowClassName}
        />

        {company && !tableLoading && (
          <div className="mt-3">
            <PaginationBar info={pagination} onPage={onPageChange} pageSize={pageSize} onPageSizeChange={onPageSizeChange} />
          </div>
        )}
      </CardBody>
    </Card>
  )
}

export default AssetTableSection
