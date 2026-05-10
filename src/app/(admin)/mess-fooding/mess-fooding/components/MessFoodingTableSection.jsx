'use client'

import React from 'react'
import { Card, CardBody, CardHeader, Button, InputGroup, Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import PaginationBar from '@/components/PaginationBar'

function MessFoodingTableSection({
  data,
  columns,
  actions,
  loading,
  pagination,
  onPageChange,
  pageSize,
  onPageSizeChange,
  searchInput,
  onRowClick,
  rowClassName,
  onSearchChange,
  company,
  searchDisabled = false,
  hideSearch = false,
}) {
  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="py-2 border-bottom bg-transparent">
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
            <div style={{ maxWidth: 320, width: '100%' }}>
              <InputGroup size="sm">
                <InputGroup.Text className="bg-light border-end-0 border-0">
                  <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                </InputGroup.Text>
                <Form.Control
                  className="border-start-0 bg-light border-0"
                  type="text"
                  placeholder="Search mess fooding..."
                  value={searchInput}
                  onChange={(e) => onSearchChange(e.target.value)}
                  disabled={!company || searchDisabled}
                  autoComplete="off"
                />
                {searchInput && (
                  <Button variant="link" className="text-muted p-0 pe-2 bg-light border-0" onClick={() => onSearchChange('')}>
                    <IconifyIcon icon="solar:close-circle-broken" />
                  </Button>
                )}
              </InputGroup>
            </div>
          )}
        </div>
      </CardHeader>

      <CardBody className="p-0">
        <TableView
          data={data}
          columns={columns}
          actions={actions}
          loading={loading}
          onRowClick={onRowClick}
          rowClassName={rowClassName}
          emptyText={!company ? 'Select a company to load records.' : 'No mess fooding records found.'}
        />

        {company && data.length > 0 && !loading && (
          <div className="p-3 border-top">
            <PaginationBar info={pagination} onPageChange={onPageChange} pageSize={pageSize} onPageSizeChange={onPageSizeChange} />
          </div>
        )}
      </CardBody>
    </Card>
  )
}

export default MessFoodingTableSection
