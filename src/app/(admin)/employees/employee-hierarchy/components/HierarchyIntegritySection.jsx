'use client'

import { Badge, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import PaginationBar from '@/components/table/PaginationBar'

/**
 * One paged section of the integrity report.
 *
 * Each section pages independently against its own `<key>_page` parameter,
 * because the panel is an accordion -- paging through the 300-odd unassigned
 * employees must not reset a different section the reader also has open.
 */
const HierarchyIntegritySection = ({
  section,
  columns,
  hint,
  loading = false,
  onPageChange,
  pageSize,
  onPageSizeChange,
  rowAction = null,
}) => {
  const rows = section?.results || []
  const count = section?.count || 0
  const totalPages = section?.total_pages || 0
  const page = section?.page || 1

  return (
    <>
      <p className="text-secondary fs-13">{hint}</p>

      <div className="position-relative">
        {loading && (
          <div
            className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
            style={{ background: 'rgba(var(--bs-body-bg-rgb), 0.6)', zIndex: 2 }}
          >
            <Spinner animation="border" size="sm" variant="primary" />
          </div>
        )}

        <Table responsive size="sm" hover className="mb-0 align-middle">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key}>{column.label}</th>
              ))}
              {rowAction && <th className="text-end">Action</th>}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (rowAction ? 1 : 0)} className="text-secondary fs-13">
                  Nothing to show on this page.
                </td>
              </tr>
            ) : rows.map((row, index) => (
              <tr key={`${row.employee_id || row}-${index}`}>
                {columns.map((column) => (
                  <td key={column.key} className={column.mono ? 'font-monospace fs-13' : 'fs-13'}>
                    {typeof row === 'string' ? row : (row[column.key] ?? '—')}
                  </td>
                ))}
                {rowAction && (
                  <td className="text-end">
                    <AppButton
                      variant="outline-primary"
                      icon={rowAction.icon}
                      onClick={() => rowAction.onClick(row)}
                    >
                      {rowAction.label}
                    </AppButton>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </Table>
      </div>

      {/* Only worth a pagination bar when there is more than one page of it. */}
      {totalPages > 1 && (
        <PaginationBar
          compact
          info={{
            currentPage: page,
            totalPage: totalPages,
            previousPage: page > 1 ? page - 1 : null,
            nextPage: page < totalPages ? page + 1 : null,
          }}
          onPage={onPageChange}
          pageSize={pageSize}
          onPageSizeChange={onPageSizeChange}
          pageSizeOptions={[10, 20, 50, 100]}
          disabled={loading}
        />
      )}

      {count > rows.length && (
        <div className="text-secondary fs-12 mt-1">
          Showing {rows.length} of <Badge bg="secondary-subtle" text="body" className="border">{count}</Badge>
        </div>
      )}
    </>
  )
}

export default HierarchyIntegritySection
