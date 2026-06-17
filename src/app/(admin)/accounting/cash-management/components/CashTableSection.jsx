import { Card, CardHeader, CardBody } from 'react-bootstrap'
import TableView from '@/components/TableView'
import TableSearch from '@/components/TableSearch'
import PaginationBar from '@/components/PaginationBar'

const CashTableSection = ({
  data,
  columns,
  actions,
  loading,
  pagination,
  searchText,
  setSearchText,
  pageSize,
  onPageChange,
  onPageSizeChange,
  companyId,
}) => {
  return (
    <Card className="border mb-2">
      <CardHeader className="py-2 border-bottom">
        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
          <small className="text-muted">
            {companyId && !loading && (
              <>
                Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                <span className="fw-semibold text-dark">{pagination.totalPage}</span>
                {pagination.totalRecords > 0 && (
                  <>
                    {' '}
                    - <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total account
                    {pagination.totalRecords !== 1 ? 's' : ''}
                  </>
                )}
              </>
            )}
          </small>
          <TableSearch
            value={searchText}
            onChange={setSearchText}
            placeholder="Search By Account Name, Number"
          />
        </div>
      </CardHeader>

      <CardBody className="p-0">
        <TableView
          data={data}
          columns={columns}
          actions={actions}
          loading={loading}
          emptyText={companyId ? 'No Cash Positions Found' : 'Select Company To View Cash Position'}
          srStartsFrom={Number((pagination.currentPage - 1) * pageSize)}
        />

        {!loading && pagination.totalPage > 0 && (
          <div className="p-3 border-top">
            <PaginationBar
              info={pagination}
              onPage={onPageChange}
              pageSize={pageSize}
              onPageSizeChange={onPageSizeChange}
              disabled={loading}
            />
          </div>
        )}
      </CardBody>
    </Card>
  )
}

export default CashTableSection
