'use client'

import { Card, CardBody, CardHeader } from 'react-bootstrap'
import TableView from '@/components/table/TableView'
import TableSearch from '@/components/table/TableSearch'
import PaginationBar from '@/components/table/PaginationBar'

const TermsAndConditionsTableSection = ({
  data = [],
  columns = [],
  actions = [],
  pagination = { currentPage: 1, totalPage: 1, totalRecords: 0 },
  tableLoading = false,
  searchText = '',
  onSearchChange = () => {},
  pageSize = 20,
  onPageSizeChange = () => {},
  onPageChange = () => {},
  company = '',
  onRowClick = () => {},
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

          <TableSearch
            value={searchText}
            onChange={onSearchChange}
            placeholder="Search by title, description..."
            disabled={!company}
            width={320}
          />
        </div>
      </CardHeader>

      <CardBody className="p-3">
        <TableView
          data={data}
          columns={columns}
          actions={actions}
          loading={tableLoading}
          emptyText={!company ? 'Select A Company To Load Terms & Conditions.' : 'No Terms & Conditions Found.'}
          onRowClick={onRowClick}
          rowClassName="entity-list-row"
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

export default TermsAndConditionsTableSection
