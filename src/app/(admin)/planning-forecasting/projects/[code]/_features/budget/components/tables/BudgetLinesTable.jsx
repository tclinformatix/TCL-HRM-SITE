'use client'

import TableView from '@/components/table/TableView'
import { useBudgetLinesTableConfig } from '../../hooks/useBudgetLinesTableConfig'

export default function BudgetLinesTable({
  lines,
  linesLoading,
  isDraft,
  can,
  onEdit,
  onDelete,
}) {
  const { columns, actions } = useBudgetLinesTableConfig({
    isDraft,
    can,
    onEdit: (row) => onEdit?.(row),
    onDelete: (row) => onDelete?.(row),
  })

  return (
    <TableView
      data={lines}
      columns={columns}
      actions={actions}
      loading={linesLoading}
      emptyText="No budget lines. Add lines, or load from BOQ / resource costs."
      showSerial={true}
    />
  )
}
