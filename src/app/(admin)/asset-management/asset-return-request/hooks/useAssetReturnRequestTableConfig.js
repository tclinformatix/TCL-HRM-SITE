import { useMemo } from 'react'
import { truncateText } from '@/utils/text'

export const useAssetReturnRequestTableConfig = ({
  router,
  company,
  can,
  setSelected,
  setDeleteError,
  deleteConfirmModal,
  recordHistoryModal,
}) => {
  const columns = useMemo(
    () => [
      {
        label: 'Asset',
        key: 'asset_name',
        render: (_, record) => (
          <div>
            <div className="entity-name-link fw-semibold text-dark">{truncateText(record.assignment?.asset_name, 25) || '—'}</div>
            <small className="text-muted">{record.assignment?.asset_code || '—'}</small>
          </div>
        ),
      },
      {
        label: 'Employee',
        key: 'employee_name',
        render: (_, record) => truncateText(record.assignment?.operator_information?.employee_full_name, 20) || '—',
      },
      {
        label: 'Reason',
        key: 'reason',
        render: (val) => truncateText(val, 30),
      },
      {
        label: 'Condition',
        key: 'condition',
      },
      {
        label: 'Status',
        key: 'status',
        render: (value) => {
          const colors = {
            Pending: 'warning',
            Approved: 'success',
            Rejected: 'danger',
          }
          return <span className={`badge bg-${colors[value] || 'secondary'}-subtle text-${colors[value] || 'secondary'}`}>{value}</span>
        },
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        onClick: (row) => router.push(`/asset-management/asset-return-request/${row.pk}${company ? `?company=${company}` : ''}`),
      },
      {
        key: 'delete',
        label: 'Delete Request',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: can.delete,
        onClick: (row) => {
          setSelected(row)
          setDeleteError('')
          deleteConfirmModal.show()
        },
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can.auditView,
        onClick: (row) => {
          setSelected(row)
          recordHistoryModal.show()
        },
      },
    ],
    [can.delete, can.auditView, company, deleteConfirmModal, recordHistoryModal, router, setDeleteError, setSelected],
  )

  return { columns, actions }
}
