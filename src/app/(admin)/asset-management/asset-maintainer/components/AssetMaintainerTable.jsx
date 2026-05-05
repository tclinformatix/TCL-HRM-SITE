'use client'

import { useCallback, useMemo } from 'react'
import { Badge, Button, Card, CardBody, CardHeader, Form, InputGroup } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import PaginationBar from '@/components/PaginationBar'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'

const getEmployeeLabel = (employee) => {
  if (!employee) return '—'
  const name = employee.employee_full_name || employee.employee_name || 'Unnamed Employee'
  const employeeId = employee.employee_id ? ` (${employee.employee_id})` : ''
  return `${name}${employeeId}`
}

const AssetMaintainerTable = ({
  rows = [],
  loading = false,
  pagination = {},
  pageSize = 10,
  company = '',
  category = '',
  subCategory = '',
  permissions = { view: false, delete: false, auditView: false },
  onView,
  onHistory,
  onDelete,
  onPageChange,
  onPageSizeChange,
  searchText = '',
  onSearchChange = () => {},
  onClearSearch = () => {},
  companyName = '',
  deleteModalShow = false,
  deleteModalHide,
  deleteLoading = false,
  deleteError = '',
  onDeleteConfirm,
  selectedItem = null,
  historyModalShow = false,
  historyModalHide,
  historyData = null,
  recordHistoryShow = false,
  recordHistoryHide,
}) => {
  const columns = useMemo(
    () => [
      { key: 'id', label: 'ID' },
      { key: 'category_name', label: 'Category', render: (value) => <span>{value || '—'}</span> },
      { key: 'sub_category_name', label: 'Sub Category', render: (value) => <span>{value || '—'}</span> },
      {
        key: 'employee',
        label: 'Employee',
        render: (value) => (
          <div>
            <div className="fw-medium text-dark">{getEmployeeLabel(value)}</div>
            <div className="text-muted small">{value?.employee_designation_title || '—'}</div>
          </div>
        ),
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        onClick: onView,
      },
      {
        key: 'history',
        label: 'History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: permissions.auditView,
        onClick: onHistory,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: permissions.delete,
        onClick: onDelete,
      },
    ],
    [onDelete, onHistory, onView, permissions.auditView, permissions.delete],
  )

  return (
    <>
      <Card>
        <CardHeader className="py-2 border-bottom">
          <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
            <small className="text-muted">
              {company && !loading && (
                <>
                  Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                  <span className="fw-semibold text-dark">{pagination.totalPage}</span> —{' '}
                  <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record{pagination.totalRecords !== 1 ? 's' : ''}
                </>
              )}
            </small>

            <div style={{ maxWidth: 320, width: '100%' }}>
              <InputGroup>
                <InputGroup.Text className="bg-light border-end-0">
                  <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                </InputGroup.Text>
                <Form.Control
                  className="border-start-0 bg-light"
                  placeholder="Search maintainer..."
                  value={searchText}
                  onChange={(e) => onSearchChange(e.target.value)}
                  disabled={!company}
                />
                {searchText && (
                  <Button variant="outline-secondary" onClick={onClearSearch}>
                    <IconifyIcon icon="solar:close-circle-broken" />
                  </Button>
                )}
              </InputGroup>
            </div>
          </div>
        </CardHeader>

        <CardBody className="p-3">
          <TableView
            columns={columns}
            data={rows}
            loading={loading}
            actions={actions}
            emptyText={!company ? 'Select a company to load maintainers.' : 'No maintainers found.'}
            onRowClick={(row) => onView(row)}
            rowClassName={() => 'entity-list-row'}
          />

          {company && !loading && (
            <div className="mt-3">
              <PaginationBar info={pagination} pageSize={pageSize} onPageSizeChange={onPageSizeChange} onPage={onPageChange} />
            </div>
          )}
        </CardBody>
      </Card>

      <DeleteConfirmModal
        show={deleteModalShow}
        onHide={deleteModalHide}
        title="Delete Asset Maintainer"
        body={`Delete ${selectedItem?.employee?.employee_full_name || 'this maintainer'}?`}
        onConfirm={onDeleteConfirm}
        loading={deleteLoading}
        error={deleteError}
      />

      <HistoryViewModal show={historyModalShow} fetchData={() => historyData} onHide={historyModalHide} />
      <RecordHistoryModal show={recordHistoryShow} fetchData={() => historyData} onHide={recordHistoryHide} />
    </>
  )
}

export default AssetMaintainerTable
