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

export const useMyAssetReturnRequestTableConfig = ({
  can,
  onDelete,
  onView,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'pk',
        label: 'ID',
        render: (value) => (
          <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace">
            #{value ?? '—'}
          </Badge>
        ),
      },
      {
        key: 'asset_name',
        label: 'Asset',
        render: (_, row) => (
          <div>
            <div className="fw-semibold text-dark">{truncateText(row.assignment?.asset_name || '—', 30)}</div>
            <div className="fs-12 text-muted">{row.assignment?.asset_code || '—'}</div>
          </div>
        ),
      },
      {
        key: 'reason',
        label: 'Reason',
        render: (value) => truncateText(value || '—', 30),
      },
      {
        key: 'condition',
        label: 'Condition',
        render: (value) => truncateText(value || '—', 20),
      },
      {
        key: 'status',
        label: 'Status',
        render: (value) => (
          <Badge bg={getStatusColor(value)} className="bg-opacity-25 text-dark fw-bold">
            {formatStatus(value)}
          </Badge>
        ),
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
        onClick: onView,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: can.delete,
        onClick: onDelete,
      },
      {
        key: 'history',
        label: 'Request History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        onClick: onHistory,
      },
    ],
    [can.delete, onDelete, onView, onHistory],
  )

  return { columns, actions }
}
