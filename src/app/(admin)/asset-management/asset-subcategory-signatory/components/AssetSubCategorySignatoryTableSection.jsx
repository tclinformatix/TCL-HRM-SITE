'use client'

import { Card, CardBody, CardHeader } from 'react-bootstrap'
import TableView from '@/components/table/TableView'
import PaginationBar from '@/components/table/PaginationBar'

const AssetSubCategorySignatoryTableSection = ({
  data = [],
  columns = [],
  actions = [],
  pagination = {
 currentPage: 1,
totalPage: 1,
totalRecords: 0 
},
  tableLoading = false,
  pageSize = 20,
  onPageSizeChange = () => {},
  onPageChange = () => {},
  onRowClick = null,
  rowClassName = null,
  company = '',
  emptyText = 'No records found.',
}) => {
  return (
    <Card>
      <CardHeader className="py-2 border-bottom">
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
      </CardHeader>

      <CardBody className="p-3">
        <TableView
          data={data}
          columns={columns}
          actions={actions}
          loading={tableLoading}
          emptyText={emptyText}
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

export default AssetSubCategorySignatoryTableSection
