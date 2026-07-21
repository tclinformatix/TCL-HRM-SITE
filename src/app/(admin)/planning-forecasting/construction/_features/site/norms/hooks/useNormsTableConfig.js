import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useNormsTableConfig = ({
  onEdit,
  onDelete,
  onHistory,
  onView,
  optionMaps,
}) => {
  const columns = useMemo(() => [
    {
      key: 'boq_code',
      label: 'BOQ / WBS',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v, r) => {
        if (v) return `BOQ: ${v}`
        if (r.work_breakdown) return `WBS: ${r.work_breakdown}`
        return '—'
      },
    },
    {
      key: 'crew_definition',
      label: 'Crew Definition',
      whiteSpace: 'normal',
      render: (v) => v || '—',
    },
    {
      key: 'expected_output_per_day',
      label: 'Expected Output / Day',
      align: 'end',
      render: (v) => (v != null ? Number(v).toFixed(3) : '0.000'),
    },
    {
      key: 'unit',
      label: 'Unit',
      render: (v) => optionMaps.uom?.[v] || v || '—',
    },
    {
      key: 'is_active',
      label: 'Status',
      align: 'center',
      render: (v) => (
        <Badge bg={v ? 'success' : 'secondary'}>
          {v ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
  ], [optionMaps])

  const actions = useMemo(() => [
    {
      key: 'view',
      onClick: onView,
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
  ], [onEdit, onDelete, onHistory, onView])

  return {
    columns,
    actions,
  }
}

export default useNormsTableConfig
