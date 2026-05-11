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
      <CardHeader className="py-3 border-bottom bg-white">
        <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
          <div className="d-flex align-items-center gap-2">
            <div className="bg-primary bg-opacity-10 p-2 rounded-3 text-primary d-flex align-items-center justify-content-center">
              <IconifyIcon icon="solar:checklist-minimalistic-bold-duotone" size={20} />
            </div>
            <div>
              <h6 className="mb-0 fw-bold">Credited Records</h6>
              <small className="text-muted">
                {company && payPeriod && !loading ? (
                  <>
                    <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total records found
                  </>
                ) : 'Select filters to view data'}
              </small>
            </div>
          </div>

          <div className="d-flex align-items-center gap-3">
            {company && payPeriod && !loading && data.length > 0 && (
              <div className="d-flex align-items-center gap-3 bg-light border border-dashed border-primary border-opacity-25 px-3 py-2 rounded-3 shadow-sm">
                <div className="d-flex flex-column align-items-end">
                  <span className="text-muted text-uppercase fw-bold tracking-tighter" style={{ fontSize: '10px' }}>Total Credited</span>
                  <span className="fw-bolder text-primary fs-18 lh-1">
                    <small className="fs-12 fw-normal me-1 text-muted">BDT</small>
                    {Number(grandTotal).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="bg-primary bg-opacity-10 p-2 rounded-circle text-primary shadow-sm d-flex align-items-center justify-content-center" style={{ width: 32, height: 32 }}>
                  <IconifyIcon icon="solar:wad-of-money-bold-duotone" size={18} />
                </div>
              </div>
            )}

            {!hideSearch && (
              <div style={{ maxWidth: 350, width: '100%' }}>
                <InputGroup className="shadow-none border rounded-3 overflow-hidden bg-light">
                  <InputGroup.Text className="bg-transparent border-0 pe-1">
                    <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                  </InputGroup.Text>
                  <Form.Control
                    className="border-0 bg-transparent py-2"
                    style={{ fontSize: '13px' }}
                    type="text"
                    placeholder="Search records..."
                    value={searchText}
                    onChange={(e) => onSearchChange(e.target.value)}
                    disabled={!company || searchDisabled}
                    autoComplete="off"
                  />
                  {searchText && (
                    <Button variant="link" className="text-muted p-0 pe-2 text-decoration-none" onClick={onClearSearch}>
                      <IconifyIcon icon="solar:close-circle-bold" size={18} />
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
