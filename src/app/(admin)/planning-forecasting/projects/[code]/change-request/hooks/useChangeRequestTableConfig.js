import { useMemo } from 'react'
import { defineColumn, makeTextColumn } from '@/core'

export const useChangeRequestTableConfig = ({ onView, onHistory }) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'cr_number',
        label: 'CR Number',
        underlineOnHover: true,
        width: 140,
        render: (value) => (
          <div className="fw-semibold font-monospace text-dark fs-13">{value || '—'}</div>
        ),
      }),
      makeTextColumn({
        key: 'title',
        label: 'Title',
        weight: 'semibold',
        width: 200,
      }),
      defineColumn({
        key: 'change_type',
        label: 'Type',
        width: 100,
        render: (value) => <span className="text-capitalize">{value || '—'}</span>,
      }),
      defineColumn({
        key: 'impact_schedule_days',
        label: 'Schedule Impact',
        align: 'end',
        width: 120,
        render: (value) => (
          <span className="font-monospace fw-semibold">{value ?? 0} days</span>
        ),
      }),
      defineColumn({
        key: 'impact_cost',
        label: 'Cost Impact',
        align: 'end',
        width: 120,
        render: (value) => (
          <span className="font-monospace fw-semibold">
            {value ? Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
          </span>
        ),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        align: 'center',
        width: 100,
      }),
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        onClick: onView,
      },
      {
        key: 'history',
        onClick: onHistory,
      },
    ],
    [onView, onHistory]
  )

  return { columns, actions, searchPlaceholder: 'search by title...' }
}
