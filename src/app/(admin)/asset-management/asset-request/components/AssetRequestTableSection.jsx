'use client'

import React from 'react'
import { Card, CardBody, CardHeader, Table, Badge, Button, InputGroup, Form, Spinner, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import PaginationBar from '@/components/PaginationBar'

function AssetRequestTableSection({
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
            <div style={{ maxWidth: 320, width: '100%' }}>
              <InputGroup size="sm">
                <InputGroup.Text className="bg-light border-end-0">
                  <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                </InputGroup.Text>
                <Form.Control
                  className="border-start-0 bg-light"
                  type="text"
                  placeholder="Search requests..."
                  value={searchInput}
                  onChange={(e) => onSearchChange(e.target.value)}
                  disabled={!company || searchDisabled}
                  autoComplete="off"
                />
                {searchInput && (
                  <Button variant="outline-secondary" onClick={() => onSearchChange('')}>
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
          emptyText={!company ? 'Select a company to load asset requests.' : 'No asset requests found.'}
        />

        {company && data.length > 0 && !loading && (
          <div className="mt-3">
            <PaginationBar info={pagination} onPage={onPageChange} pageSize={pageSize} onPageSizeChange={onPageSizeChange} />
          </div>
        )}
      </CardBody>
    </Card>
  )
}

export default AssetRequestTableSection
