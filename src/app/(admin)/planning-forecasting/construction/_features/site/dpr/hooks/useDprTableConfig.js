import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'
import formatDate from '@/utils/formatDate'

export const useDprTableConfig = ({
  onDelete,
  onHistory,
  onView,
  loadingViewId,
  optionMaps,
}) => {
  const columns = useMemo(() => [
    {
      key: 'report_date',
      label: 'Report Date',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v) => <span className="fw-medium font-monospace fs-13">{v ? formatDate(v) : '—'}</span>,
    },
    {
      key: 'project_code',
      label: 'Project Code',
      whiteSpace: 'normal',
      render: (v) => v || '—',
    },
    {
      key: 'location_ref',
      label: 'Location',
      whiteSpace: 'normal',
      render: (v) => v || '—',
    },
    {
      key: 'weather',
      label: 'Weather',
      render: (v, r) => optionMaps.weather_choice?.[v] || r.weather_display || v || '—',
    },
    {
      key: 'weather_lost_hours',
      label: 'Lost Hours',
      align: 'end',
      render: (v) => (v != null ? `${Number(v).toFixed(1)} h` : '0.0 h'),
    },
    {
      key: 'status',
      label: 'Status',
      align: 'center',
      render: (v, r) => <StatusBadge value={v} status_display={optionMaps.status?.[v] || r.status_display} />,
    },
  ], [optionMaps])

  const actions = useMemo(() => [
    {
      key: 'view',
      onClick: onView,
      loading: (row) => row.id === loadingViewId,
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
  ], [onDelete, onHistory, onView, loadingViewId])

  return {
    columns,
    actions,
  }
}

export default useDprTableConfig
