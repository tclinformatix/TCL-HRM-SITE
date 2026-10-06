'use client'

import React from 'react'
import { Card, CardBody, CardHeader } from 'react-bootstrap'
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

function MessFoodingHeaderTableSection({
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
  searchDisabled = false,
  hideSearch = false,
  emptyAction = null,
}) {
  return (
    <>
      <TableStyles />
      <Card className="border-0 shadow-sm">
      <CardHeader className="py-2.5 border-bottom">
        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
          <small className="text-muted">
            {company && !loading && (
              <>
                Page <span className="fw-semibold text-body">{pagination.currentPage}</span> of{' '}
                <span className="fw-semibold text-body">{pagination.totalPage}</span> -{' '}
                <span className="fw-semibold text-body">{pagination.totalRecords}</span> total record{pagination.totalRecords !== 1 ? 's' : ''}
              </>
            )}
          </small>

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
      </CardHeader>

      <CardBody className="p-3">
        <TableView
          data={data}
          columns={columns}
          actions={actions}
          loading={loading}
          onRowClick={onRowClick}
          rowClassName={rowClassName}
          emptyText={!company ? 'Select a company to load records.' : 'No mess fooding header records found.'}
          emptyAction={company && !loading ? emptyAction : null}
        />

        {company && !loading && (
          <div className="mt-3">
            <PaginationBar info={pagination} onPageChange={onPageChange} pageSize={pageSize} onPageSizeChange={onPageSizeChange} />
          </div>
        )}
      </CardBody>
      </Card>
    </>
  )
}

export default MessFoodingHeaderTableSection
