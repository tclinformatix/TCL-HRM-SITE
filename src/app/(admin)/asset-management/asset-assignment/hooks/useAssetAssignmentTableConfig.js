import { useMemo } from 'react'
import { truncateText } from '@/utils/text'

export const useAssetAssignmentTableConfig = ({
  can,
  company,
  removeModal,
  recordHistoryModal,
  setSelected,
  setRemoveError,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'asset_name',
        label: 'Asset',
        render: (value, record) => (
          <div>
            <div className="entity-name-link fw-semibold text-dark">{truncateText(value, 25)}</div>
            <small className="text-muted">{record?.asset_code || '—'}</small>
          </div>
        ),
      },
      { key: 'assigned_from', label: 'Assigned From' },
      { key: 'assigned_to', label: 'Assigned To' },
      {
        key: 'asset_assignment_status',
        label: 'Status',
        render: (value) => <span className="fw-semibold text-dark">{value || '—'}</span>,
      },
      {
        key: 'operator_information',
        label: 'Operator',
        render: (_, record) => truncateText(record?.operator_information?.employee_full_name || record?.operator_information?.employee_id, 20),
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
        visible: can.view,
        onClick: (row) => window.location.assign(`/asset-management/asset-assignment/${row.pk}?company=${company}`),
      },
      {
        key: 'remove',
        label: 'Remove',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: can.delete,
        visibleWhen: (row) => row.asset_assignment_status?.toLowerCase() === 'assigned',
        onClick: (row) => {
          setSelected(row)
          setRemoveError('')
          removeModal.show()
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
    [can, company, removeModal, recordHistoryModal, setSelected, setRemoveError],
  )

  return { columns, actions }
}
