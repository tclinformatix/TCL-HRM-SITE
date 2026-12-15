'use client'

import { Badge, Form, Table } from 'react-bootstrap'
import PaginationBar from '@/components/table/PaginationBar'
import TableSearch from '@/components/table/TableSearch'
import StatusBadge from '@/components/ui/StatusBadge'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatDate from '@/utils/formatDate'
import { formatCurrency } from '@/utils/numberFormatter'

/**
 * Salary holds as a table — the run workspace's On Hold tab and the company hold register.
 *
 * Active holds can be ticked for release when `selectable`; a released hold shows who
 * released it, when, and the note they left, so the history answers "why was this person
 * paid late?" without opening the audit log.
 *
 * Pass `list` (a `useServerQueryList`) to page and search it on the server; `holds` is then
 * the current page. Without it the table shows `holds` as given.
 */
const HoldsTable = ({
  holds = [],
  selectable = false,
  selectedIds = [],
  onToggle,
  onToggleAll,
  showRun = false,
  loading = false,
  emptyText = 'No salary is on hold.',
  list = null,
  toolbar = null,
}) => {
  const active = holds.filter((h) => h.status === 'ACTIVE')
  const allSelected = active.length > 0 && active.every((h) => selectedIds.includes(h.id))

  return (
    <>
    {(list || toolbar) && (
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
        <div>{toolbar}</div>
        {list && (
          <TableSearch
            placeholder="Search name, ID, reason or run…"
            value={list.search}
            onChange={list.setSearch}
            width={300}
          />
        )}
      </div>
    )}
    <div className="border rounded overflow-auto" style={{ maxHeight: 460 }}>
      <Table hover size="sm" className="mb-0 fs-13 align-middle">
        <thead className="table-light position-sticky top-0">
          <tr>
            {selectable && (
              <th style={{ width: 36 }}>
                <Form.Check
                  type="checkbox"
                  checked={allSelected}
                  disabled={active.length === 0}
                  onChange={(e) => onToggleAll?.(e.target.checked, active.map((h) => h.id))}
                  aria-label="Select all active holds"
                />
              </th>
            )}
            <th>Employee</th>
            {showRun && <th>Payroll Run</th>}
            <th>Reason</th>
            <th>Held</th>
            <th className="text-end">Owed</th>
            <th className="text-center">Status</th>
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr><td colSpan={7} className="text-center text-muted py-4">Loading holds…</td></tr>
          )}
          {!loading && holds.length === 0 && (
            <tr>
              <td colSpan={7} className="text-center text-muted py-4">
                <IconifyIcon icon="solar:shield-check-broken" className="fs-20 d-block mx-auto mb-1 text-success" />
                {emptyText}
              </td>
            </tr>
          )}
          {!loading && holds.map((hold) => (
            <tr key={hold.id}>
              {selectable && (
                <td>
                  {hold.status === 'ACTIVE' ? (
                    <Form.Check
                      type="checkbox"
                      checked={selectedIds.includes(hold.id)}
                      onChange={() => onToggle?.(hold.id)}
                    />
                  ) : <span className="text-muted">—</span>}
                </td>
              )}
              <td>
                <span className="font-monospace fw-semibold">{hold.employee_id}</span>
                {hold.employee_full_name && (
                  <span className="text-muted ms-2">{hold.employee_full_name}</span>
                )}
              </td>
              {showRun && (
                <td>
                  <div className="fw-medium">{hold.run_name}</div>
                  <small className="text-muted">{hold.pay_period_name}</small>
                </td>
              )}
              <td style={{ maxWidth: 320 }}>
                <Badge bg="danger-subtle" className="text-danger fs-10 mb-1">
                  {hold.category_display}
                </Badge>
                <div className="text-body text-wrap">{hold.reason}</div>
                {hold.status === 'RELEASED' && hold.release_note && (
                  <div className="text-success fs-12 mt-1">
                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                    {hold.release_note}
                  </div>
                )}
              </td>
              <td className="text-nowrap">
                <div>{formatDate(hold.held_at)}</div>
                <small className="text-muted">{hold.held_by?.name || '—'}</small>
                {hold.status === 'RELEASED' && (
                  <div className="fs-12 text-muted">
                    Released {formatDate(hold.released_at)}
                    {hold.released_by?.name && ` by ${hold.released_by.name}`}
                  </div>
                )}
              </td>
              <td className="text-end font-monospace">
                {hold.outstanding != null ? formatCurrency(hold.outstanding) : '—'}
              </td>
              <td className="text-center">
                <StatusBadge
                  value={hold.status.toLowerCase()}
                  status_display={hold.status === 'ACTIVE' ? 'On hold' : 'Released'}
                  variant={hold.status === 'ACTIVE' ? 'danger' : 'success'}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
    {list && list.pagination.totalPage > 1 && (
      <PaginationBar
        compact
        info={list.pagination}
        onPage={list.setPage}
        pageSize={list.pageSize}
        onPageSizeChange={list.setPageSize}
      />
    )}
    </>
  )
}

export default HoldsTable
