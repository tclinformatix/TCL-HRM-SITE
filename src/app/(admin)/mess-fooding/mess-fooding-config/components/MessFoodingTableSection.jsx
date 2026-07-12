'use client'

import React from 'react'
import { Card, CardBody, CardHeader, InputGroup, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/table/TableView'
import PaginationBar from '@/components/table/PaginationBar'

function MessFoodingTableSection({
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
    <Card>
      <CardHeader className="py-2 border-bottom">
        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
          <small className="text-muted">
            {company && !loading && (
              <>
                Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                <span className="fw-semibold text-dark">{pagination.totalPage}</span> -{' '}
                <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record{pagination.totalRecords !== 1 ? 's' : ''}
              </>
            )}
          </small>

          {!hideSearch && (
            <div style={{
 maxWidth: 320,
width: '100%' 
}}>
              <InputGroup>
                <InputGroup.Text className="bg-light border-end-0">
                  <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                </InputGroup.Text>
                <Form.Control
                  className="border-start-0 bg-light"
                  type="text"
                  placeholder="Search mess fooding..."
                  value={searchText}
                  onChange={(e) => onSearchChange(e.target.value)}
                  disabled={!company || searchDisabled}
                  autoComplete="off"
                />
                {searchText && (
                  <AppButton variant="outline-secondary" onClick={onClearSearch}>
                    <IconifyIcon icon="solar:close-circle-broken" />
                  </AppButton>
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
          emptyText={!company ? 'Select a company to load records.' : 'No mess fooding records found.'}
          emptyAction={company && !loading ? emptyAction : null}
        />

        {company && !loading && (
          <div className="mt-3">
            <PaginationBar info={pagination} onPage={onPageChange} pageSize={pageSize} onPageSizeChange={onPageSizeChange} />
          </div>
        )}
      </CardBody>
    </Card>
  )
}

export default MessFoodingTableSection
