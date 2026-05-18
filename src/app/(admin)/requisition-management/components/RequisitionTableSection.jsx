import { Button, Card, CardBody, Form, InputGroup } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import PaginationBar from '@/components/PaginationBar'

/**
 * RequisitionTableSection
 *
 * A reusable table section for requisition lists (e.g. All Requisitions, Approved Requisitions).
 */
const RequisitionTableSection = ({
  title = 'Requisitions',
  data,
  columns,
  actions,
  pagination,
  tableLoading,
  searchText,
  onSearchChange,
  onClearSearch,
  pageSize,
  onPageSizeChange,
  onPageChange,
  onRowClick,
  emptyAction,
  canCreate = false,
  onCreateRequisition,
  createLabel = 'Create Requisition',
  searchPlaceholder = 'Search requisition no, description…',
  emptyText,
}) => {
  const totalCount = pagination.totalRecords ?? pagination.totalData ?? 0
  const resolvedEmptyText = emptyText || (searchText
    ? `No requisitions match "${searchText}".`
    : 'No requisitions found for the selected filters.')

  return (
    <>
      {/* ── Toolbar ─────────────────────────────────────────────────────── */}
      <div className="d-flex justify-content-between align-items-center mb-2 gap-2 flex-wrap">
        <span className="fw-medium">
          {title}
          <span className="text-muted ms-2 small">
            ({totalCount} records · page {pagination.currentPage}/{pagination.totalPage})
          </span>
        </span>

        <div className="d-flex gap-2 flex-wrap align-items-center">
          <InputGroup className="req-search-input" style={{ width: 300 }}>
            <InputGroup.Text className="bg-light border-end-0">
              <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
            </InputGroup.Text>
            <Form.Control
              className="border-start-0 bg-light"
              placeholder={searchPlaceholder}
              value={searchText}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {searchText && (
              <Button variant="outline-secondary" onClick={onClearSearch}>
                <IconifyIcon icon="solar:close-circle-broken" />
              </Button>
            )}
          </InputGroup>

          {canCreate && (
            <Button variant="primary" size="sm" onClick={onCreateRequisition} style={{ whiteSpace: 'nowrap' }}>
              <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
              {createLabel}
            </Button>
          )}
        </div>
      </div>

      {/* ── Table ────────────────────────────────────────────────────────── */}
      <Card className="border mb-2">
        <CardBody className="p-0 requisition-list-table">
          <TableView
            data={data}
            columns={columns}
            actions={actions}
            loading={tableLoading}
            bordered
            emptyText={resolvedEmptyText}
            emptyAction={emptyAction}
            srStartsFrom={Number((pagination.currentPage - 1) * (pageSize || 20))}
            onRowClick={onRowClick}
            rowClassName={() => 'entity-list-row'}
          />
        </CardBody>
      </Card>

      <PaginationBar
        info={pagination}
        onPage={onPageChange}
        pageSize={pageSize}
        onPageSizeChange={onPageSizeChange}
      />
    </>
  )
}

export default RequisitionTableSection
