import { useMemo } from 'react'
import { formatAmount, formatCeil3Decimals } from '@/utils/numberFormatter'

export const useBudgetLinesTableConfig = ({
  isDraft,
  can,
  onEdit,
  onDelete,
}) => {
  const columns = useMemo(
    () => [
      { key: 'description', label: 'Description', underlineOnHover:true },
      { key: 'category_name', label: 'Category' },
      { key: 'cost_type', label: 'Cost Type', render: (val) => <span className="text-capitalize">{val}</span> },
      { key: 'cost_center_name', label: 'Cost Center' },
      { key: 'department_ref', label: 'Dept' },
      {
        key: 'quantity',
        label: 'Qty',
        align: 'right',
        render: (val, row) => (
          <>
            {val != null ? formatCeil3Decimals(val) : '—'} {row.unit || ''}
          </>
        ),
      },
      {
        key: 'unit_rate',
        label: 'Rate',
        align: 'right',
        render: (val) => (val != null ? formatCeil3Decimals(val) : '—'),
      },
      {
        key: 'planned_amount',
        label: 'Planned',
        align: 'right',
        render: (val, row) => (
          <span className="fw-semibold">
            {formatAmount(row.planned_amount_base ?? val ?? 0)}
          </span>
        ),
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-secondary',
        visible: isDraft && can.update,
        onClick: onEdit,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: isDraft && can.update,
        onClick: onDelete,
      },
    ],
    [isDraft, can.update, onEdit, onDelete]
  )

  return { columns, actions }
}
