import { useMemo } from 'react'
import {
  defineColumn,
  formatDate,
  makeQuantityColumn,
  makeTextColumn,
  StatusBadge,
} from '@/core'

export const useDprTableConfig = ({
  onDelete,
  onHistory,
  onView,
  loadingViewId,
  optionMaps,
}) => {
  const columns = useMemo(() => [
    defineColumn({
      key: 'report_date',
      label: 'Report Date',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v) => <span className="fw-medium font-monospace fs-13">{v ? formatDate(v) : '—'}</span>,
    }),
    makeTextColumn({
      key: 'project_code',
      label: 'Project Code',
      whiteSpace: 'normal',
    }),
    makeTextColumn({
      key: 'location_ref',
      label: 'Location',
      whiteSpace: 'normal',
    }),
    defineColumn({
      key: 'weather',
      label: 'Weather',
      render: (v, r) => optionMaps.weather_choice?.[v] || r.weather_display || v || '—',
    }),
    makeQuantityColumn({
      key: 'weather_lost_hours',
      label: 'Lost Hours',
      decimals: 1,
      unit: 'h',
      nullDisplay: '0.0 h',
      weight: 'normal',
    }),
    defineColumn({
      key: 'status',
      label: 'Status',
      align: 'center',
      render: (v, r) => <StatusBadge value={v} status_display={optionMaps.status?.[v] || r.status_display} />,
    }),
  ], [optionMaps])

  const actions = useMemo(() => [
    {
      key: 'view',
      onClick: onView,
      loading: (row) => row.id === loadingViewId,
    },
    {
      key: 'delete',
      visibleWhen: (row) => row.can_delete,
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
