'use client'

import React from 'react'
import { Card, CardBody, CardHeader, Button, InputGroup, Form } from 'react-bootstrap'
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

function MessFoodingCreditedTableSection({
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
        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
          <div className="d-flex align-items-center gap-3">
             <small className="text-muted">
                {company && payPeriod && !loading && (
                <>
                    Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                    <span className="fw-semibold text-dark">{pagination.totalPage}</span> -{' '}
                    <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record{pagination.totalRecords !== 1 ? 's' : ''}
                </>
                )}
            </small>
            {company && payPeriod && !loading && data.length > 0 && (
               <div className="d-flex align-items-center gap-1 border-start ps-3 ms-1">
                 <span className="text-muted fs-12">Grand Total:</span>
                 <span className="fw-bold text-primary fs-13">{Number(grandTotal).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
               </div>
            )}
          </div>

            {!hideSearch && (
              <div style={{ maxWidth: 320, width: '100%' }}>
                <InputGroup size="sm">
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
                  ? 'Please select a Pay Period to view credited records.' 
                  : 'No credited records found for this period.'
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

export default MessFoodingCreditedTableSection
