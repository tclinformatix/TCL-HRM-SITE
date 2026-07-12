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
      {
 key: 'description',
label: 'Description',
underlineOnHover:true 
},
      {
 key: 'category_name',
label: 'Category' 
},
      {
 key: 'cost_type',
label: 'Cost Type',
render: (val) => <span className="text-capitalize">{val}</span> 
},
      {
 key: 'cost_center_name',
label: 'Cost Center' 
},
      {
 key: 'department_ref',
label: 'Dept' 
},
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

  return {
 columns,
actions 
}
}
