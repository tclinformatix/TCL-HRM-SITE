import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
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
        underlineOnHover: true,
        render: (value, record) => (
          <div>
            <div className="fw-semibold text-dark">{truncateText(value, 25)}</div>
            <small className="text-muted">{record?.asset_code || '—'}</small>
          </div>
        ),
      },
      {
        key: 'assigned_from',
        label: 'Assigned From',
        align: 'center',
        render: (value) => (value ? new Date(value).toLocaleDateString('en-GB') : '—'),
      },
      {
        key: 'assigned_to',
        label: 'Assigned To',
        align: 'center',
        render: (value) => (value ? new Date(value).toLocaleDateString('en-GB') : '—'),
      },
      {
        key: 'operator_information',
        label: 'Operator',
        render: (_, record) => truncateText(record?.operator_information?.employee_full_name || record?.operator_information?.employee_id, 20),
      },
      {
        key: 'asset_assignment_status',
        label: 'Status',
        align: 'center',
        render: (value) => {
          if (!value) return '—'
          let bg = 'primary'
          const valUpper = value.toUpperCase()
          if (valUpper === 'ACTIVE' || valUpper === 'ASSIGNED') bg = 'success'
          else if (valUpper === 'RETURNED' || valUpper === 'COMPLETED') bg = 'secondary'
          return (
            <Badge bg={bg} className="text-capitalize fw-semibold">
              {value}
            </Badge>
          )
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
        visible: can.view,
        onClick: (row) => window.location.assign(`/asset-management/asset-assignment/${row.pk}?company=${company}`),
      },
      {
        key: 'remove',
        label: 'Remove',
        icon: 'solar:minus-circle-broken',
        variant: 'soft-danger',
        visible: can.delete,
        visibleWhen: (row) => row.can_remove_assignment,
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
