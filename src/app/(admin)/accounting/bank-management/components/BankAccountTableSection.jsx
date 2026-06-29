'use client'

import { Card, CardBody, CardHeader, Form, InputGroup } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/table/TableView'
import PaginationBar from '@/components/table/PaginationBar'

const BankAccountTableSection = ({
  data = [],
  columns = [],
  actions = [],
  pagination = { currentPage: 1, totalPage: 1, totalData: 0, previousPage: null, nextPage: null },
  tableLoading = false,
  searchText = '',
  onSearchChange = () => {},
  onClearSearch = () => {},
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

          <div style={{ maxWidth: 350, width: '100%' }}>
            <InputGroup size="sm">
              <InputGroup.Text className="bg-light border-end-0">
                <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
              </InputGroup.Text>
              <Form.Control
                className="border-start-0 bg-light"
                placeholder="Search by Branch Name, Account Number, Account Name"
                value={searchText}
                onChange={(e) => onSearchChange(e.target.value)}
                disabled={!company}
              />
              {searchText && (
                <Button variant="outline-secondary" size="sm" onClick={onClearSearch}>
                  <IconifyIcon icon="solar:close-circle-broken" />
                </Button>
              )}
            </InputGroup>
          </div>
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
