import { useMemo } from 'react'
import { defineColumn, makeBadgeColumn, makeTextColumn } from '@/core'
import { STATUS_COLORS } from '../utils/helper'

export const useAccountHistoryTableConfig = () => {
  const columns = useMemo(
    () => [
      makeBadgeColumn({
        key: 'from_status',
        label: 'From',
        align: 'center',
        variantMap: STATUS_COLORS,
        variant: 'secondary',
        badgeClassName: 'text-capitalize fw-semibold',
        getValue: (r) => (r.from_status ? String(r.from_status).toLowerCase() : r.from_status),
      }),
      makeBadgeColumn({
        key: 'to_status',
        label: 'To',
        align: 'center',
        variantMap: STATUS_COLORS,
        variant: 'secondary',
        badgeClassName: 'text-capitalize fw-semibold',
        getValue: (r) => (r.to_status ? String(r.to_status).toLowerCase() : r.to_status),
      }),
      makeTextColumn({ key: 'action_note', label: 'Note', tone: 'muted', size: '12' }),
      defineColumn({
        key: 'acted_at',
        label: 'When',
        align: 'center',
        render: (v) => (v ? new Date(v).toLocaleString('en-GB') : '—'),
      }),
    ],
    [],
  )

  return { columns }
}
