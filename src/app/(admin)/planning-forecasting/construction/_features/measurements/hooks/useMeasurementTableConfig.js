import { useMemo } from 'react'
import { formatAmount, formatMoney } from '@/utils/numberFormatter'
import StatusBadge from '@/components/planning/StatusBadge'

export const useMeasurementTableConfig = ({ onEdit, onDelete, onHistory, onVerify, onView, loadingViewId, can, staticUtils }) => {
  const columns = useMemo(() => [
    {
      key: 'measurement_no',
      label: 'WM No',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v) => <span className="fw-medium font-monospace fs-13">{v || '—'}</span>,
    },
    {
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
    },
    {
      key: 'location_ref',
      label: 'Location Ref',
      render: (v) => v || '—',
    },
    {
      key: 'period_from',
      label: 'Period',
      render: (v, r) => (r.period_from ? `${r.period_from} to ${r.period_to}` : '—'),
    },
    {
      key: 'current_qty',
      label: 'Current Qty',
      align: 'end',
      render: (v) => (v != null ? formatAmount(v) : '—'),
    },
    {
      key: 'cumulative_qty',
      label: 'Cumulative',
      align: 'end',
      render: (v) => (v != null ? formatAmount(v) : '—'),
    },
    {
      key: 'rate_snapshot',
      label: 'Rate',
      align: 'end',
      render: (v) => (v != null ? formatMoney(v) : '—'),
    },
    {
      key: 'measured_value',
      label: 'Value',
      align: 'end',
      render: (v) => (v != null ? formatMoney(v) : '—'),
    },
    {
      key: 'status',
      label: 'Status',
      align: 'center',
      render: (v, r) => <StatusBadge value={v} status_display={staticUtils.status[v] || r.status_display} />,
    },
  ], [staticUtils])

  const actions = useMemo(() => [
    {
      key: 'view',
      label: 'View',
      icon: 'solar:eye-broken',
      variant: 'soft-info',
      title: 'View Details',
      onClick: onView,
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
      onClick: onEdit,
    },
    {
      key: 'delete',
      visibleWhen: (row) => row.status === 'draft',
      onClick: onDelete,
    },
    {
      key: 'history',
      onClick: onHistory,
    },
  ], [onEdit, onDelete, onHistory, onVerify, onView, loadingViewId, can])

  return {
    columns,
    actions,
  }
}

export default useMeasurementTableConfig
