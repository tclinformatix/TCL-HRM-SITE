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

const formatDate = (date) => {
  if (!date) return '—'
  return new Date(date).toLocaleDateString('en-GB')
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
        key: 'asset_details',
        label: 'Asset Details',
        underlineOnHover: true,
        render: (_, row) => (
          <div style={{ minWidth: '180px' }}>
            <div className="fw-bold text-dark">{truncateText(row.assignment?.asset_name || '—', 40)}</div>
            <div className="fs-12 text-muted font-monospace">{row.assignment?.asset_code || '—'}</div>
          </div>
        ),
      },
      {
        key: 'assignment_status',
        label: 'Assignment Status',
        align: 'center',
        render: (_, row) => {
          const val = row.assignment?.asset_assignment_status || '—'
          const valUpper = val.toUpperCase()
          let color = 'primary'
          if (valUpper === 'ACTIVE' || valUpper === 'ASSIGNED') color = 'success'
          else if (valUpper === 'RETURNED' || valUpper === 'COMPLETED') color = 'secondary'

          return (
            <Badge bg={color} className="fw-semibold px-2">
              {val}
            </Badge>
          )
        },
      },
      {
        key: 'assigned_from',
        label: 'Assigned From',
        align: 'center',
        render: (_, row) => <span className="fs-13 text-dark">{formatDate(row.assignment?.assigned_from)}</span>,
      },
      {
        key: 'assigned_to',
        label: 'Assigned To',
        align: 'center',
        render: (_, row) => <span className="fs-13 text-dark">{formatDate(row.assignment?.assigned_to)}</span>,
      },
      {
        key: 'reason',
        label: 'Reason for Return',
        render: (value) => <div className="fs-13 text-dark" style={{ minWidth: '150px', whiteSpace: 'normal' }}>{truncateText(value || '—', 100)}</div>,
      },
      {
        key: 'condition',
        label: 'Condition',
        render: (value) => <div className="fs-13 text-muted" style={{ minWidth: '120px', whiteSpace: 'normal' }}>{truncateText(value || '—', 50)}</div>,
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (value) => {
          const color = getStatusColor(value)
          return (
            <Badge bg={color} className="fw-bold">
              {formatStatus(value)}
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
        onClick: onView,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: can.delete,
        visibleWhen: (row) => row.status?.toUpperCase() === 'PENDING',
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
