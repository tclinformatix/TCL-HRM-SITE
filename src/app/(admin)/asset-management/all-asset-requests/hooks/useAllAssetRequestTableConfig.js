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
        key: 'id',
        label: 'ID',
        render: (value) => (
          <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace">
            #{value ?? '—'}
          </Badge>
        ),
      },
      {
        key: 'requester',
        label: 'Requester',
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
        render: (value) => truncateText(value || '—', 30),
      },
      {
        key: 'created_at',
        label: 'Date',
        render: (value) => (value ? new Date(value).toLocaleDateString('en-GB') : '—'),
      },
      {
        key: 'request_type',
        label: 'Type',
        render: (value) => (
          <Badge bg={value?.toLowerCase() === 'project' ? 'info' : 'primary'} className="bg-opacity-25 text-dark text-capitalize fw-semibold">
            {value?.toLowerCase() ?? '—'}
          </Badge>
        ),
      },
      {
        key: 'project',
        label: 'Project',
        render: (value) => truncateText(value || '—', 15),
      },
      {
        key: 'category_name',
        label: 'Category',
        render: (value, row) => truncateText(row.category?.category_name || row.category?.name || value, 20),
      },
      {
        key: 'sub_category',
        label: 'Sub Category',
        render: (value) => truncateText(value, 20),
      },
      {
        key: 'quantity',
        label: 'Qty',
        render: (value) => value ?? 1,
      },
      {
        key: 'required_date',
        label: 'Required By',
        render: (value) => (value ? new Date(value).toLocaleDateString('en-GB') : '—'),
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
      {
        key: 'asset_assignment_status',
        label: 'Assignment',
        render: (value) => (
          <Badge bg="light" className="text-muted fw-normal border">
            {value || 'Pending'}
          </Badge>
        ),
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
        visible: (row) => can.assign && row.status === 'APPROVED' && row.asset_assignment_status !== 'Assigned',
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
    [can.delete, can.assign, onDelete, onView, onHistory, onAssign],
  )

  return { columns, actions }
}
