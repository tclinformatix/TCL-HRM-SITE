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

export const useAssetReturnRequestTableConfig = ({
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
        key: 'operator',
        label: 'Requester / Operator',
        render: (_, row) => (
          <div style={{ minWidth: '160px' }}>
            <div className="fs-13 fw-medium text-dark">{row.assignment?.operator_information?.employee_full_name || '—'}</div>
            <div className="fs-12 text-muted">{row.assignment?.operator_information?.employee_id || '—'}</div>
            <Badge bg="light" className="text-muted border fw-normal py-0 px-1 mt-1" style={{ fontSize: '10px' }}>
              {row.assignment?.requester_information?.asset_request_type || '—'}
            </Badge>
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
        label: 'Reason',
        render: (val) => <div className="fs-13 text-dark" style={{ minWidth: '150px', whiteSpace: 'normal' }}>{toText(val)}</div>,
      },
      {
        key: 'condition',
        label: 'Condition',
        render: (val) => <div className="fs-13 text-muted" style={{ minWidth: '120px', whiteSpace: 'normal' }}>{toText(val)}</div>,
      },
      {
        key: 'status',
        label: 'Request Status',
        align: 'center',
        render: (val) => {
          const color = getStatusColor(val)
          return (
            <Badge bg={color} className="fw-bold">
              {formatStatus(val)}
            </Badge>
          )
        },
      },
    ],
    [],
  )

  const toText = (value) => {
    if (!value) return '—'
    return String(value)
  }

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
    [onView, onHistory],
  )

  return { columns, actions }
}
