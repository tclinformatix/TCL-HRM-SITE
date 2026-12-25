import { useMemo } from 'react'
import {
  defineColumn,
  formatCeil3Decimals,
  formatMoney,
  makeTextColumn,
} from '@/core'

export const useBudgetLinesTableConfig = ({
  isDraft,
  can,
  onEdit,
  onDelete,
}) => {
  const columns = useMemo(
    () => [
      makeTextColumn({ key: 'description', label: 'Description', underlineOnHover: true }),
      makeTextColumn({ key: 'category_name', label: 'Category' }),
      defineColumn({ key: 'cost_type', label: 'Cost Type', render: (val) => <span className="text-capitalize">{val}</span> }),
      makeTextColumn({ key: 'cost_center_name', label: 'Cost Center' }),
      makeTextColumn({ key: 'department_ref', label: 'Dept' }),
      defineColumn({
        key: 'quantity',
        label: 'Qty',
        align: 'end',
        render: (val, row) => (
          <>
            {val != null ? formatCeil3Decimals(val) : '—'} {row.unit_symbol || ''}
          </>
        ),
      }),
      defineColumn({
        key: 'unit_rate',
        label: 'Rate',
        align: 'end',
        render: (val) => (val != null ? formatCeil3Decimals(val) : '—'),
      }),
      defineColumn({
        key: 'planned_amount',
        label: 'Planned',
        align: 'end',
        render: (val, row) => (
          <span className="fw-semibold">
            {formatMoney(row.planned_amount_base ?? val ?? 0)}
          </span>
        ),
      }),
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        visible: isDraft,
        onClick: onEdit,
      },
      {
        key: 'delete',
        visible: isDraft,
        onClick: onDelete,
      },
    ],
    [isDraft, onEdit, onDelete]
  )

  return { columns, actions }
}
