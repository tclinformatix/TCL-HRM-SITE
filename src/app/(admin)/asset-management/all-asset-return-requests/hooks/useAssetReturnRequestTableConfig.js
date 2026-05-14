import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { truncateText } from '@/utils/text'

const getStatusColor = (status) => {
  switch (status?.toUpperCase()) {
    case 'PENDING': return 'warning'
    case 'APPROVED': return 'success'
    case 'REJECTED': return 'danger'
    default: return 'primary'
  }
}

const formatStatus = (value) => {
  if (!value) return '—'
  return String(value)
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

export const useAssetReturnRequestTableConfig = ({
  can,
  onView,
  onEdit,
  onDelete,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'pk',
        label: 'ID',
        render: (val) => <span className="fw-bold text-dark">#{val || '—'}</span>,
      },
      {
        key: 'asset_details',
        label: 'Asset Details',
        render: (_, row) => (
          <div>
            <div className="fw-bold text-dark">{truncateText(row.assignment?.asset_name || '—', 40)}</div>
            <div className="d-flex align-items-center gap-2">
              <span className="fs-12 text-muted font-monospace">{row.assignment?.asset_code || '—'}</span>
              <Badge bg="light" className="text-muted border fw-normal py-0 px-1">
                {row.assignment?.operator_information?.employee_full_name || '—'}
              </Badge>
            </div>
          </div>
        ),
      },
      {
        key: 'reason',
        label: 'Reason',
        render: (val) => truncateText(val || '—', 35),
      },
      {
        key: 'condition',
        label: 'Condition',
        render: (val) => <span className="text-muted fs-13">{truncateText(val || '—', 20)}</span>,
      },
      {
        key: 'status',
        label: 'Status',
        render: (val) => (
          <Badge bg={getStatusColor(val)} className="bg-opacity-25 text-dark fw-bold">
            {formatStatus(val)}
          </Badge>
        ),
      },
      {
        key: 'created_at',
        label: 'Created Date',
        render: (val) => (
          <span className="fs-13 text-dark">
            {val ? new Date(val).toLocaleDateString('en-GB') : '—'}
          </span>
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
        variant: 'soft-info',
        onClick: onView,
      },
      {
        key: 'history',
        label: 'History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        onClick: onHistory,
      },
    ],
    [can.update, can.delete, onView, onEdit, onDelete, onHistory],
  )

  return { columns, actions }
}
