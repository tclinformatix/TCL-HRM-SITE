'use client'

import { Card, CardBody, CardHeader, Form, InputGroup } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/table/TableView'
import PaginationBar from '@/components/table/PaginationBar'

function AssetAssignmentTableSection({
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
  rowClassName = null,
  emptyAction = null,
  searchDisabled = false,
}) {
  return (
    <Card>
      <CardHeader className="py-2 border-bottom">
        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
          <small className="text-muted">
            {company && !tableLoading && (
              <>
                Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                <span className="fw-semibold text-dark">{pagination.totalPage}</span> -{' '}
                <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record{pagination.totalRecords !== 1 ? 's' : ''}
              </>
            )}
          </small>

          <div style={{ maxWidth: 320, width: '100%' }}>
            <Form onSubmit={(e) => e.preventDefault()} autoComplete="off">
              <InputGroup size="sm">
                <InputGroup.Text className="bg-light border-end-0">
                  <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                </InputGroup.Text>
                {searchDisabled ? (
                  <div
                    className="form-control border-start-0 bg-light text-muted d-flex align-items-center opacity-75"
                    style={{ cursor: 'not-allowed', fontSize: '0.875rem', height: '100%' }}>
                    {searchText || 'Search assignments...'}
                  </div>
                ) : (
                  <Form.Control
                    id="asset-assignment-table-search-field"
                    name="asset_assignment_table_search_field"
                    className="border-start-0 bg-light"
                    type="text"
                    placeholder="Search assignments..."
                    value={searchText}
                    onChange={(e) => onSearchChange(e.target.value)}
                    disabled={!company}
                    autoComplete="off"
                  />
                )}
                {searchText && (
                  <AppButton variant="outline-secondary" onClick={onClearSearch}>
                    <IconifyIcon icon="solar:close-circle-broken" />
                  </AppButton>
                )}
              </InputGroup>
            </Form>
          </div>
        </div>
      </CardHeader>

      <CardBody className="p-3">
        <TableView
          data={data}
          columns={columns}
          actions={actions}
          loading={tableLoading}
          onRowClick={onRowClick}
          rowClassName={rowClassName}
          emptyText={!company ? 'Select a company to load asset assignments.' : 'No asset assignments found.'}
          emptyAction={company && !tableLoading ? emptyAction : null}
        />

        {company && data.length > 0 && !tableLoading && (
          <div className="mt-3">
            <PaginationBar info={pagination} onPage={onPageChange} pageSize={pageSize} onPageSizeChange={onPageSizeChange} disabled={searchDisabled} />
          </div>
        )}
      </CardBody>
    </Card>
  )
}

export default AssetAssignmentTableSection
