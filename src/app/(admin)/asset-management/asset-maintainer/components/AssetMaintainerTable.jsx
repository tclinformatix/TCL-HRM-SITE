'use client'

import { useMemo } from 'react'
import { Card, CardBody } from 'react-bootstrap'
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
  searchText = '',
  permissions = { view: false, delete: false, auditView: false },
  onView,
  onHistory,
  onDelete,
  onPageChange,
  onPageSizeChange,
  // Modal props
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
        <CardBody>
          <TableView columns={columns} rows={rows} loading={loading} actions={actions} />
          <PaginationBar info={pagination} pageSize={pageSize} onPageSizeChange={onPageSizeChange} onPage={onPageChange} />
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
