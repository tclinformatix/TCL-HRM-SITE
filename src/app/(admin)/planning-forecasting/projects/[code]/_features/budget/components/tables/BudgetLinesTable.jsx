'use client'

import SmartTableSection from '@/components/table/SmartTableSection'
import { useBudgetLinesTableConfig } from '../../hooks/useBudgetLinesTableConfig'

export default function BudgetLinesTable({
  lines,
  linesLoading,
  isDraft,
  can,
  onEdit,
  onDelete,
  onPageChange,
  onPageSizeChange,
}) {
  const { columns, actions } = useBudgetLinesTableConfig({
    isDraft,
    can,
    onEdit: (row) => onEdit?.(row),
    onDelete: (row) => onDelete?.(row),
  })

  return (
    <SmartTableSection
      title="Lines List"
      titleBadge={lines.count || 0}
      data={lines.results || []}
      columns={columns}
      actions={actions}
      tableLoading={linesLoading}
      emptyText="No budget lines. Add lines, or load from BOQ / resource costs."
      showSerial={true}
      pagination={{
        currentPage: lines.current_page || 1,
        totalPage: lines.total_pages || 1,
        previousPage: lines.previous ? (lines.current_page - 1) : null,
        nextPage: lines.next ? (lines.current_page + 1) : null,
        totalRecords: lines.count || 0,
      }}
      onPageChange={onPageChange}
      pageSize={lines.page_size || 20}
      onPageSizeChange={onPageSizeChange}
      company="active"
    />
  )
}
