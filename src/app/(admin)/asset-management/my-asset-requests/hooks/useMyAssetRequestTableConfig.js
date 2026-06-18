import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { truncateText } from '@/utils/text'

const getStatusColor = (status) => {
  switch (status?.toUpperCase()) {
    case 'DRAFT':
      return 'secondary'
    case 'SUBMITTED':
      return 'info'
    case 'APPROVED':
      return 'success'
    case 'REJECTED':
      return 'danger'
    case 'MODIFICATION_REQUESTED':
      return 'warning'
    default:
      return 'primary'
  }
}

const formatStatus = (value) => {
  if (!value) return '—'
  return String(value)
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

export const useMyAssetRequestTableConfig = ({ can, onDelete, onView, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'category_name',
        label: 'Category',
        underlineOnHover: true,
        render: (value, row) => (
          <div className="d-flex flex-column">
            <span className="fw-semibold text-dark">
              {truncateText(row.category?.category_name || row.category?.name || value, 25)}
            </span>
            <small className="text-muted">{truncateText(row.sub_category_name || row.sub_category || '—', 20)}</small>
          </div>
        ),
      },
      {
        key: 'description',
        label: 'Description',
        render: (value) => (
          <div className="fs-13 text-dark" style={{ minWidth: '80px', whiteSpace: 'normal' }}>
            {truncateText(value || '—', 25)}
          </div>
        ),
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
        visibleWhen: (row) => row.status?.toUpperCase() === 'DRAFT',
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
