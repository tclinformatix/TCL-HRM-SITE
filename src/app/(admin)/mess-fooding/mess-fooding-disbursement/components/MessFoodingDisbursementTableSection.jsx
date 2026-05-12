'use client'

import React from 'react'
import { Card, CardBody, CardHeader, Button, InputGroup, Form, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import PaginationBar from '@/components/PaginationBar'

const TableStyles = () => (
  <style jsx global>{`
    .text-underline-hover:hover {
      text-decoration: underline !important;
      text-underline-offset: 4px;
    }
  `}</style>
)

function MessFoodingDisbursementTableSection({
  data,
  columns,
  actions,
  loading,
  pagination,
  onPageChange,
  pageSize,
  onPageSizeChange,
  searchText = '',
  onSearchChange = () => {},
  onClearSearch = () => {},
  onRowClick,
  rowClassName,
  company,
  payPeriod,
  searchDisabled = false,
  hideSearch = false,
  emptyAction = null,
  grandTotal = 0,
}) {
  return (
    <Card className="border-0 shadow-sm">
      <TableStyles />
      <CardHeader className="py-2 border-bottom bg-light bg-opacity-50">
        <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
          <small className="text-muted">
            {company && payPeriod && !loading && (
              <>
                Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                <span className="fw-semibold text-dark">{pagination.totalPage}</span> —{' '}
                <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record{pagination.totalRecords !== 1 ? 's' : ''}
              </>
            )}
          </small>

          <div className="d-flex align-items-center gap-4">
            {company && payPeriod && !loading && data.length > 0 && (
              <div className="d-flex align-items-center gap-2">
                <span className="text-muted fs-12 fw-medium text-uppercase tracking-wider">Total Disbursement</span>
                <Badge bg="primary" className="bg-opacity-10 text-primary fs-15 py-1 px-3 fw-bold border border-primary border-opacity-10">
                  {Number(grandTotal).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </Badge>
              </div>
            )}

            {!hideSearch && (
              <div style={{ width: 320 }}>
                <InputGroup size="sm shadow-sm">
                  <InputGroup.Text className="bg-light border-end-0">
                    <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                  </InputGroup.Text>
                  <Form.Control
                    className="border-start-0 bg-light"
                    type="text"
                    placeholder="Search by Company, Location or Period..."
                    value={searchText}
                    onChange={(e) => onSearchChange(e.target.value)}
                    disabled={!company || searchDisabled}
                    autoComplete="off"
                  />
                  {searchText && (
                    <Button variant="outline-secondary" onClick={onClearSearch}>
                      <IconifyIcon icon="solar:close-circle-broken" />
                    </Button>
                  )}
                </InputGroup>
              </div>
            )}
          </div>
        </div>
      </CardHeader>

      <CardBody className="p-3">
          <TableView
            data={data}
            columns={columns}
            actions={actions}
            loading={loading}
            onRowClick={onRowClick}
            rowClassName={rowClassName}
            emptyText={
              !company 
                ? 'Select a company to load records.' 
                : !payPeriod 
                  ? 'Please select a Pay Period to view disbursement records.' 
                  : 'No disbursement records found for this period.'
            }
            emptyAction={company && payPeriod && !loading ? emptyAction : null}
          />

          {company && payPeriod && !loading && (
            <div className="mt-3">
              <PaginationBar info={pagination} onPageChange={onPageChange} pageSize={pageSize} onPageSizeChange={onPageSizeChange} />
            </div>
          )}
        </CardBody>
      </Card>
  )
}

export default MessFoodingDisbursementTableSection
