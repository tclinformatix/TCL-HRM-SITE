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
  can,
  onView,
  onEdit,
  onDelete,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'asset_details',
        label: 'Asset Details',
        render: (_, row) => (
          <div>
            <div className="fw-bold text-dark entity-name-link">{truncateText(row.assignment?.asset_name || '—', 40)}</div>
            <div className="d-flex align-items-center gap-2">
              <span className="fs-12 text-muted font-monospace">{row.assignment?.asset_code || '—'}</span>
              <Badge bg="info" className="bg-opacity-10 text-info border-info fw-normal py-0 px-1" style={{ fontSize: '10px' }}>
                {row.assignment?.asset_assignment_status || '—'}
              </Badge>
            </div>
          </div>
        ),
      },
      {
        key: 'operator',
        label: 'Requester / Operator',
        render: (_, row) => (
          <div>
            <div className="fs-13 fw-medium text-dark">{row.assignment?.operator_information?.employee_full_name || '—'}</div>
            <div className="fs-12 text-muted">{row.assignment?.operator_information?.employee_id || '—'}</div>
          </div>
        ),
      },
      {
        key: 'assignment_period',
        label: 'Assignment Period',
        render: (_, row) => (
          <div className="fs-12 text-dark">
            <div><span className="text-muted">From:</span> {formatDate(row.assignment?.assigned_from)}</div>
            <div><span className="text-muted">To:</span> {formatDate(row.assignment?.assigned_to)}</div>
          </div>
        ),
      },
      {
        key: 'request_type',
        label: 'Type',
        render: (_, row) => {
          const type = row.assignment?.requester_information?.asset_request_type || '—'
          return (
            <Badge bg={type?.toLowerCase() === 'project' ? 'info' : 'primary'} className="bg-opacity-25 text-dark text-capitalize fw-semibold">
              {type?.toLowerCase()}
            </Badge>
          )
        },
      },
      {
        key: 'reason',
        label: 'Reason & Condition',
        render: (_, row) => (
          <div style={{ minWidth: '150px' }}>
            <div className="fs-13 text-dark fw-medium" title={row.reason}>{truncateText(row.reason || '—', 30)}</div>
            <div className="fs-12 text-muted italic" title={row.condition}>Cond: {truncateText(row.condition || '—', 20)}</div>
          </div>
        ),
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
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-primary',
        visible: can.update,
        onClick: onEdit,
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
