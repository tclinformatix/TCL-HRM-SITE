import PaginationBar from '@/components/PaginationBar'
import TableView from '@/components/TableView'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { Button, Card, CardBody, CardHeader, Form, InputGroup } from 'react-bootstrap'

function AssetReturnRequestTableSelection({
  company,
  tableLoading,
  pagination = { currentPage: 1, totalPage: 1, totalRecords: 0 },
  searchText,
  handleSearchChange,
  handleClearSearch,
  data = [],
  columns = [],
  actions = [],
  onRowClick,
  rowClassName,
  handlePageChange,
  handlePageSizeChange,
  pageSize,
  searchDisabled = false,
}) {
  console.log({ columns, actions })
  return (
    <Card>
      <CardHeader className="py-2 border-bottom">
        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
          <small className="text-muted">
            {company && !tableLoading && (
              <>
                Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                <span className="fw-semibold text-dark">{pagination.totalPage}</span> -{' '}
                <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record{pagination.totalRecords !== 1 ? 's' : ''}
              </>
            )}
          </small>

          <div style={{ maxWidth: 320, width: '100%' }}>
            <InputGroup>
              <InputGroup.Text className="bg-light border-end-0">
                <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
              </InputGroup.Text>
              <Form.Control
                className="border-start-0 bg-light"
                placeholder="Name, code, category name..."
                value={searchText}
                onChange={(e) => handleSearchChange(e.target.value)}
                disabled={!company || searchDisabled}
              />
              {searchText && (
                <Button variant="outline-secondary" onClick={handleClearSearch}>
                  <IconifyIcon icon="solar:close-circle-broken" />
                </Button>
              )}
            </InputGroup>
          </div>
        </div>
      </CardHeader>
      <CardBody>
        <TableView
          data={data}
          columns={columns}
          actions={actions}
          loading={tableLoading}
          onRowClick={onRowClick}
          rowClassName={rowClassName}
          srStartsFrom={(pagination.currentPage - 1) * pageSize}
          emptyText={'No Asset Return Requests found'}
        />
        {company && data.length > 0 && !tableLoading && (
          <div className="mt-3">
            <PaginationBar info={pagination} onPage={handlePageChange} pageSize={pageSize} onPageSizeChange={handlePageSizeChange} />
          </div>
        )}
      </CardBody>
    </Card>
  )
}

export default AssetReturnRequestTableSelection
