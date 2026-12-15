import { useMemo } from 'react'
import {
  defineColumn,
  makeBooleanColumn,
  makeQuantityColumn,
  makeTextColumn,
} from '@/core'

export const useNormsTableConfig = ({
  onEdit,
  onDelete,
  onHistory,
  onView,
  optionMaps,
}) => {
  const columns = useMemo(() => [
    defineColumn({
      key: 'boq_code',
      label: 'BOQ / WBS',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v, r) => {
        if (v) return `BOQ: ${v}`
        if (r.work_breakdown) return `WBS: ${r.work_breakdown}`
        return '—'
      },
    }),
    makeTextColumn({
      key: 'crew_definition',
      label: 'Crew Definition',
      whiteSpace: 'normal',
    }),
    makeQuantityColumn({
      key: 'expected_output_per_day',
      label: 'Expected Output / Day',
      decimals: 3,
      nullDisplay: '0.000',
      weight: 'normal',
    }),
    defineColumn({
      key: 'unit',
      label: 'Unit',
      render: (v) => optionMaps.uom?.[v] || v || '—',
    }),
    makeBooleanColumn({
      key: 'is_active',
      label: 'Status',
      trueLabel: 'Active',
      falseLabel: 'Inactive',
      pill: false,
    }),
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
