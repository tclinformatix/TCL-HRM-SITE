'use client'

import { Card, CardBody, CardHeader, Form, InputGroup, Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import PaginationBar from '@/components/PaginationBar'

const VoucherTableSection = ({
  data = [],
  columns = [],
  actions = [],
  pagination = { currentPage: 1, totalPage: 1, totalRecords: 0 },
  tableLoading = false,
  searchText = '',
  onSearchChange = () => {},
  onClearSearch = () => {},
  pageSize = 20,
  onPageSizeChange = () => {},
  onPageChange = () => {},
  company = '',
  onRowClick = () => {},
}) => {
  return (
    <Card className="border">
      <CardHeader className="py-2 border-bottom bg-transparent">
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
          <div style={{ maxWidth: 320, width: '100%' }}>
            <InputGroup>
              <InputGroup.Text className="bg-light border-end-0">
                <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
              </InputGroup.Text>
              <Form.Control
                className="border-start-0 bg-light"
                placeholder="Search voucher no, voucher type…"
                value={searchText}
                onChange={(e) => onSearchChange(e.target.value)}
                disabled={!company}
              />
              {searchText && (
                <Button variant="outline-secondary" onClick={onClearSearch}>
                  <IconifyIcon icon="solar:close-circle-broken" />
                </Button>
              )}
            </InputGroup>
          </div>
        </div>
      </CardHeader>

      <CardBody className="p-0 voucher-management-table">
        <TableView
          data={data}
          columns={columns}
          actions={actions}
          loading={tableLoading}
          bordered
          emptyText={
            !company
              ? 'Select a company to load entries.'
              : searchText
                ? `No entries match "${searchText}".`
                : 'No entries found for the selected filters.'
          }
          srStartsFrom={Number((pagination.currentPage - 1) * pageSize)}
          onRowClick={onRowClick}
        />

        {company && !tableLoading && (
          <div className="p-3 border-top">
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

export default VoucherTableSection
