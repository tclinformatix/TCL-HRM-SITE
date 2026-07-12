import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { truncateText } from '@/utils/text'
import StatusBadge from '@/components/ui/StatusBadge'

const formatDate = (date) => {
  if (!date) return '—'
  return new Date(date).toLocaleDateString('en-GB')
}

export const useMyAssetReturnRequestTableConfig = ({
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
        render: (_, row) => <StatusBadge value={row.assignment?.asset_assignment_status} />,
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
        render: (value) => <div className="fs-13 text-dark" style={{
 minWidth: '150px',
whiteSpace: 'normal' 
}}>{truncateText(value || '—', 100)}</div>,
      },
      {
        key: 'condition',
        label: 'Condition',
        render: (value) => <div className="fs-13 text-muted" style={{
 minWidth: '120px',
whiteSpace: 'normal' 
}}>{truncateText(value || '—', 50)}</div>,
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        onClick: onView,
      },
      {
        key: 'delete',
        visibleWhen: (row) => row.status?.toUpperCase() === 'PENDING',
        onClick: onDelete,
      },
      {
        key: 'history',
        onClick: onHistory,
      },
    ],
    [onDelete, onView, onHistory],
  )

  return {
 columns,
actions 
}
}
