import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'

export const useEquipmentTableConfig = ({
  onEdit,
  onDelete,
  onHistory,
  onView,
  loadingViewId,
  optionMaps,
}) => {
  const columns = useMemo(() => [
    {
      key: 'log_date',
      label: 'Log Date',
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
      key: 'resource',
      label: 'Resource',
      whiteSpace: 'normal',
      render: (v, r) => optionMaps.resource?.[v] || r.resource_display || v || '—',
    },
    {
      key: 'working_hours',
      label: 'Working Hours',
      align: 'end',
      render: (v) => (v != null ? `${Number(v).toFixed(3)} h` : '0.000 h'),
    },
    {
      key: 'idle_hours',
      label: 'Idle Hours',
      align: 'end',
      render: (v) => (v != null ? `${Number(v).toFixed(3)} h` : '0.000 h'),
    },
    {
      key: 'breakdown_hours',
      label: 'Breakdown Hours',
      align: 'end',
      render: (v) => (v != null ? `${Number(v).toFixed(3)} h` : '0.000 h'),
    },
    {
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
    },
    {
      key: 'fuel_cost',
      label: 'Fuel Cost',
      align: 'end',
      render: (val) => (val != null ? formatAmount(val) : '—'),
    },
    {
      key: 'hire_cost',
      label: 'Hire Cost',
      align: 'end',
      render: (val) => (val != null ? formatAmount(val) : '—'),
    },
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
