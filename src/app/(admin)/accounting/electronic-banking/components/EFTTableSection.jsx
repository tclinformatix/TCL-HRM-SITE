import { Card, CardHeader, CardBody } from 'react-bootstrap'
import TableView from '@/components/table/TableView'
import TableSearch from '@/components/table/TableSearch'
import PaginationBar from '@/components/table/PaginationBar'

const EFTTableSection = ({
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
  onView,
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
                    - <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record
                    {pagination.totalRecords !== 1 ? 's' : ''}
                  </>
                )}
              </>
            )}
          </small>
          <TableSearch
            value={searchText}
            onChange={setSearchText}
            placeholder="Search By File Ref, Settlement Ref, Channel"
          />
        </div>
      </CardHeader>

      <CardBody className="p-0">
        <TableView
          data={data}
          columns={columns}
          actions={actions}
          loading={loading}
          emptyText={companyId ? 'No EFT Instructions Found' : 'Select Company To View EFT Instructions'}
          onRowClick={(r) => onView(r.id)}
          rowClassName={() => 'cursor-pointer'}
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

export default EFTTableSection
