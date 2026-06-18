import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { truncateText } from '@/utils/text'

const getStatusColor = (status) => {
  switch (status?.toUpperCase()) {
    case 'DRAFT': return 'secondary'
    case 'SUBMITTED': return 'info'
    case 'APPROVED': return 'success'
    case 'REJECTED': return 'danger'
    case 'MODIFICATION_REQUESTED': return 'warning'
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

export const useAllAssetRequestTableConfig = ({
  can,
  onDelete,
  onView,
  onHistory,
  onAssign,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'requester',
        label: 'Requester',
        underlineOnHover: true,
        render: (value) => (
          <div className="d-flex flex-column">
            <span className="fw-semibold text-dark">{value?.employee_name || '—'}</span>
            <small className="text-muted font-monospace">{value?.employee_id || ''}</small>
          </div>
        ),
      },
      {
        key: 'description',
        label: 'Description',
        render: (value) => <div className="fs-13 text-dark" style={{ minWidth: '80px', whiteSpace: 'normal' }}>{truncateText(value || '—', 25)}</div>,
      },
      {
        key: 'created_at',
        label: 'Date',
        align: 'center',
        render: (value) => (value ? new Date(value).toLocaleDateString('en-GB') : '—'),
      },
      {
        key: 'request_type',
        label: 'Type',
        align: 'center',
        render: (value) => (
          <Badge bg={value?.toLowerCase() === 'project' ? 'info' : 'primary'} className="bg-opacity-25 text-dark text-capitalize fw-semibold">
            {value?.toLowerCase() ?? '—'}
          </Badge>
        ),
      },
      {
        key: 'project',
        label: 'Project',
        render: (value) => truncateText(value || '—', 10),
      },
      {
        key: 'category_name',
        label: 'Category',
        render: (value, row) => (
          <div className="d-flex flex-column">
            <span className="text-dark fw-medium">{truncateText(row.category?.category_name || row.category?.name || value, 25)}</span>
            <small className="text-muted">{truncateText(row.sub_category_name || row.sub_category || '—', 20)}</small>
          </div>
        ),
      },
      {
        key: 'quantity',
        label: 'Qty',
        align: 'center',
        render: (value) => (
          <Badge bg="light" className="text-dark border border-light-subtle rounded-pill font-monospace fs-12 px-2.5 py-1">
            {value ?? 1}
          </Badge>
        ),
      },
      {
        key: 'required_date',
        label: 'Required By',
        align: 'center',
        render: (value) => (value ? new Date(value).toLocaleDateString('en-GB') : '—'),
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
      {
        key: 'asset_assignment_status',
        label: 'Asset Assignment',
        align: 'center',
        render: (value) => {
          const color = value === 'Assigned' ? 'success' : 'secondary'
          return (
            <Badge bg={color} className="fw-semibold">
              {value || 'Pending'}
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
        key: 'assign',
        label: 'Assign Asset',
        icon: 'solar:user-plus-broken',
        variant: 'soft-primary',
        visible: (row) => can.assign && row.status?.toUpperCase() === 'APPROVED' && row.asset_assignment_status?.toUpperCase() !== 'ASSIGNED',
        onClick: onAssign,
      },
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        onClick: onView,
      },
      {
        key: 'history',
        label: 'Request History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        onClick: onHistory,
      },
    ],
    [can.delete, can.assign, onDelete, onView, onHistory, onAssign],
  )

  return { columns, actions }
}
