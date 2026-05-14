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
        key: 'asset_name',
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
        key: 'request_type',
        label: 'Type',
        render: (_, row) => {
          const type = row.assignment?.requester_information?.asset_request_type || row.assignment?.operator_information?.asset_request_type || '—'
          return (
            <Badge bg={type?.toLowerCase() === 'project' ? 'info' : 'primary'} className="bg-opacity-25 text-dark text-capitalize fw-semibold">
              {type?.toLowerCase() ?? '—'}
            </Badge>
          )
        },
      },
      {
        key: 'assigned_from',
        label: 'Assigned From',
        render: (_, row) => (
          <span className="fs-13 text-dark">
            {row.assignment?.assigned_from ? new Date(row.assignment.assigned_from).toLocaleDateString('en-GB') : '—'}
          </span>
        ),
      },
      {
        key: 'assigned_to',
        label: 'Assigned To',
        render: (_, row) => (
          <span className="fs-13 text-dark">
            {row.assignment?.assigned_to ? new Date(row.assignment.assigned_to).toLocaleDateString('en-GB') : '—'}
          </span>
        ),
      },
      {
        key: 'reason',
        label: 'Reason for Return',
        render: (value) => truncateText(value || '—', 35),
      },
      {
        key: 'condition',
        label: 'Condition',
        render: (value) => (
          <span className="text-muted fs-13">
            {truncateText(value || '—', 20)}
          </span>
        ),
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
