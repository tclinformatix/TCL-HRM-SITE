import { useMemo } from 'react'
import StatusBadge from '@/components/planning/StatusBadge'

export const useChangeRequestTableConfig = ({ can, onView, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'cr_number',
        label: 'CR Number',
        underlineOnHover: true,
        width: 140,
        render: (value) => (
          <div className="fw-semibold font-monospace text-dark fs-13">{value || '—'}</div>
        ),
      },
      {
        key: 'title',
        label: 'Title',
        width: 200,
        render: (value) => <div className="fw-semibold text-dark fs-13">{value || '—'}</div>,
      },
      {
        key: 'change_type',
        label: 'Type',
        width: 100,
        render: (value) => <span className="text-capitalize">{value || '—'}</span>,
      },
      {
        key: 'impact_schedule_days',
        label: 'Schedule Impact',
        align: 'end',
        width: 120,
        render: (value) => (
          <span className="font-monospace fw-semibold">{value ?? 0} days</span>
        ),
      },
      {
        key: 'impact_cost',
        label: 'Cost Impact',
        align: 'end',
        width: 120,
        render: (value) => (
          <span className="font-monospace fw-semibold">
            {value ? Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
          </span>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        width: 100,
        render: (value) => <StatusBadge value={value} />,
      },
    ],
    []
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
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: () => can.auditView,
        onClick: onHistory,
      },
    ],
    [can.auditView, onView, onHistory]
  )

  return { columns, actions, searchPlaceholder: 'search by title...' }
}
