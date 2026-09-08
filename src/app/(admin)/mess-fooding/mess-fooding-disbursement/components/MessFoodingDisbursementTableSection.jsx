'use client'

import React from 'react'
import { Card, CardBody, CardHeader, Badge } from 'react-bootstrap'
import TableView from '@/components/table/TableView'
import PaginationBar from '@/components/table/PaginationBar'
import TableSearch from '@/components/table/TableSearch'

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
      <CardHeader className="py-2.5 border-bottom">
        <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
          <small className="text-muted">
            {company && payPeriod && !loading && (
              <>
                Page <span className="fw-semibold text-body">{pagination.currentPage}</span> of{' '}
                <span className="fw-semibold text-body">{pagination.totalPage}</span> —{' '}
                <span className="fw-semibold text-body">{pagination.totalRecords}</span> total record{pagination.totalRecords !== 1 ? 's' : ''}
              </>
            )}
          </small>

          <div className="d-flex align-items-center gap-3">
            {company && payPeriod && !loading && (
              <Badge bg="primary-subtle" className="text-primary border border-primary-subtle fs-13 py-1.5 px-3 rounded-pill fw-semibold font-monospace">
                Total: {Number(grandTotal).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </Badge>
            )}

            {!hideSearch && (
              <TableSearch
                value={searchText}
                onChange={onSearchChange}
                placeholder="Search by Company, Location or Period..."
                disabled={!company || searchDisabled}
                width={320}
              />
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
