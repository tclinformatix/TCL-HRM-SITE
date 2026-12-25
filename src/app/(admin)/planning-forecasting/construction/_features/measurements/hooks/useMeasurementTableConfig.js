import { useMemo } from 'react'
import StatusBadge from '@/components/planning/StatusBadge'
import {
  defineColumn,
  formatAmount,
  makeCurrencyColumn,
  makeTextColumn,
} from '@/core'

export const useMeasurementTableConfig = ({ onVerify, loadingViewId, can, staticUtils }) => {
  const columns = useMemo(() => [
    defineColumn({
      key: 'measurement_no',
      label: 'WM No',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v) => <span className="fw-medium font-monospace fs-13">{v || '—'}</span>,
    }),
    defineColumn({
      key: 'boq_code',
      label: 'BOQ Line',
      whiteSpace: 'normal',
      render: (v, r) => {
        const lineCode = r.boq_code || r.boq_line_code || r.boq_line || '—'
        const taskCode = r.schedule_task_wbs ? `${r.schedule_task_wbs} · ` : ''
        const taskName = r.schedule_task_name ? r.schedule_task_name : ''
        const taskStr = taskCode || taskName ? ` (${taskCode}${taskName})` : ''
        return `${lineCode}${taskStr}`
      },
    }),
    makeTextColumn({
      key: 'location_ref',
      label: 'Location Ref',
    }),
    defineColumn({
      key: 'period_from',
      label: 'Period',
      render: (v, r) => (r.period_from ? `${r.period_from} to ${r.period_to}` : '—'),
    }),
    defineColumn({
      key: 'current_qty',
      label: 'Current Qty',
      align: 'end',
      render: (v) => (v != null ? formatAmount(v) : '—'),
    }),
    defineColumn({
      key: 'cumulative_qty',
      label: 'Cumulative',
      align: 'end',
      render: (v) => (v != null ? formatAmount(v) : '—'),
    }),
    makeCurrencyColumn({
      key: 'rate_snapshot',
      label: 'Rate',
      symbol: '',
      allowNegative: true,
      weight: 'normal',
    }),
    makeCurrencyColumn({
      key: 'measured_value',
      label: 'Value',
      symbol: '',
      allowNegative: true,
      weight: 'normal',
    }),
    defineColumn({
      key: 'status',
      label: 'Status',
      align: 'center',
      render: (v, r) => <StatusBadge value={v} status_display={staticUtils.status[v] || r.status_display} />,
    }),
  ], [staticUtils])

  const actions = useMemo(() => [
    {
      key: 'view',
      loading: (row) => row.id === loadingViewId,
    },
    {
      key: 'verify',
      label: 'Verify',
      icon: 'solar:check-read-broken',
      variant: 'soft-success',
      title: 'Verify',
      visible: !!can.verify,
      visibleWhen: (row) => row.status === 'draft',
      onClick: onVerify,
    },
    {
      key: 'edit',
      visibleWhen: (row) => row.status === 'draft',
    },
    {
      key: 'delete',
      visibleWhen: (row) => row.status === 'draft',
    },
    'history',
  ], [onVerify, loadingViewId, can])

  return {
    columns,
    actions,
  }
}

export default useMeasurementTableConfig
