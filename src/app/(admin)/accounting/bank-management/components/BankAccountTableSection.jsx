'use client'

import { Card, CardBody, CardHeader } from 'react-bootstrap'
import TableView from '@/components/TableView'
import PaginationBar from '@/components/PaginationBar'

const BankAccountTableSection = ({
  data = [],
  columns = [],
  actions = [],
  pagination = { currentPage: 1, totalPage: 1, totalData: 0, previousPage: null, nextPage: null },
  tableLoading = false,
  onPageChange = () => {},
  pageSize = 10,
  onPageSizeChange = () => {},
  company = '',
  onRowClick = () => {},
  rowClassName = null,
}) => {
  return (
    <Card className="border mb-2">
      <CardHeader className="py-2 border-bottom">
        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
          <small className="text-muted">
            {company && !tableLoading && (
              <>
                Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                <span className="fw-semibold text-dark">{pagination.totalPage}</span> -{' '}
                <span className="fw-semibold text-dark">{pagination.totalData}</span> total record
                {pagination.totalData !== 1 ? 's' : ''}
              </>
            )}
          </small>
        </div>
      </CardHeader>

      <CardBody className="p-0">
        <TableView
          data={data}
          columns={columns}
          actions={actions}
          loading={tableLoading}
          bordered
          srStartsFrom={Number((pagination.currentPage - 1) * pageSize)}
          emptyText={company ? 'No bank accounts found for the selected filters.' : 'Select a company to load bank accounts.'}
          onRowClick={onRowClick}
          rowClassName={rowClassName}
        />

        {company && !tableLoading && (
          <div className="p-3 border-top">
            <PaginationBar
              info={pagination}
              onPage={onPageChange}
              pageSize={pageSize}
              onPageSizeChange={onPageSizeChange}
              disabled={tableLoading}
            />
          </div>
        )}
      </CardBody>
    </Card>
  )
}

export default BankAccountTableSection
