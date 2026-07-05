'use client'

import TableView from '@/components/table/TableView'
import PaginationBar from '@/components/table/PaginationBar'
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
    <>
      <TableView
        data={lines.results || []}
        columns={columns}
        actions={actions}
        loading={linesLoading}
        emptyText="No budget lines. Add lines, or load from BOQ / resource costs."
        showSerial={true}
      />
      {!linesLoading && lines.results?.length > 0 && (
        <div className="py-2 px-3 border-top d-flex align-items-center justify-content-between flex-wrap gap-2">
          <small className="text-muted">
            Page <span className="fw-semibold text-dark">{lines.current_page || 1}</span> of{' '}
            <span className="fw-semibold text-dark">{lines.total_pages || 1}</span>
          </small>
          <PaginationBar
            info={{
              currentPage: lines.current_page || 1,
              totalPage: lines.total_pages || 1,
              previousPage: lines.previous ? (lines.current_page - 1) : null,
              nextPage: lines.next ? (lines.current_page + 1) : null,
              totalRecords: lines.count || 0,
            }}
            onPage={onPageChange}
            pageSize={lines.page_size || 20}
            onPageSizeChange={onPageSizeChange}
          />
        </div>
      )}
    </>
  )
}
