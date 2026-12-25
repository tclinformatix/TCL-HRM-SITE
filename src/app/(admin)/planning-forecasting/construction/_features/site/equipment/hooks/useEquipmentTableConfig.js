import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import {
  defineColumn,
  formatDate,
  makeCurrencyColumn,
  makeQuantityColumn,
  makeTextColumn,
} from '@/core'

export const useEquipmentTableConfig = ({
  onEdit,
  onDelete,
  onHistory,
  onView,
  loadingViewId,
  optionMaps,
}) => {
  const columns = useMemo(() => [
    defineColumn({
      key: 'log_date',
      label: 'Log Date',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v) => <span className="fw-medium font-monospace fs-13">{v ? formatDate(v) : '—'}</span>,
    }),
    makeTextColumn({
      key: 'project_code',
      label: 'Project Code',
      whiteSpace: 'normal',
    }),
    defineColumn({
      key: 'resource',
      label: 'Resource',
      whiteSpace: 'normal',
      render: (v, r) => optionMaps.resource?.[v] || r.resource_display || v || '—',
    }),
    makeQuantityColumn({
      key: 'working_hours',
      label: 'Working Hours',
      decimals: 3,
      unit: 'h',
      nullDisplay: '0.000 h',
      weight: 'normal',
    }),
    makeQuantityColumn({
      key: 'idle_hours',
      label: 'Idle Hours',
      decimals: 3,
      unit: 'h',
      nullDisplay: '0.000 h',
      weight: 'normal',
    }),
    makeQuantityColumn({
      key: 'breakdown_hours',
      label: 'Breakdown Hours',
      decimals: 3,
      unit: 'h',
      nullDisplay: '0.000 h',
      weight: 'normal',
    }),
    defineColumn({
      key: 'utilisation_pct',
      label: 'Util %',
      align: 'center',
      render: (v) => {
        const val = Number(v) || 0
        return (
          <Badge
            bg={
              val >= 75
                ? 'success'
                : val >= 50
                  ? 'warning'
                  : 'danger'
            }
          >
            {v ?? '0.00'}%
          </Badge>
        )
      },
    }),
    makeCurrencyColumn({
      key: 'fuel_cost',
      label: 'Fuel Cost',
      symbol: '',
      allowNegative: true,
      weight: 'normal',
    }),
    makeCurrencyColumn({
      key: 'hire_cost',
      label: 'Hire Cost',
      symbol: '',
      allowNegative: true,
      weight: 'normal',
    }),
  ], [optionMaps])

  const actions = useMemo(() => [
    {
      key: 'view',
      onClick: onView,
      loading: (row) => row.id === loadingViewId,
    },
    {
      key: 'edit',
      onClick: onEdit,
    },
    {
      key: 'delete',
      onClick: onDelete,
    },
    {
      key: 'history',
      onClick: onHistory,
    },
  ], [onEdit, onDelete, onHistory, onView, loadingViewId])

  return {
    columns,
    actions,
  }
}

export default useEquipmentTableConfig
