'use client'

import { memo } from 'react'
import BorderedTable from './BorderedTable'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '../utils/formatters'

/** Footer cells for a daily-site table: the label spans every column before Amount. */
export const buildTotalsFooter = (columns, totals, label, hasActions) => {
  const labelSpan = Math.max(1, columns.findIndex((col) => col.key === 'amount'))
  return [
    { content: label, colSpan: labelSpan, className: 'fw-semibold text-uppercase text-muted' },
    { content: formatAmount(totals.amount), align: 'end', className: 'fw-semibold rs-total-cell rs-total-cell--req' },
    { content: formatAmount(totals.paid), align: 'end', className: 'fw-semibold rs-total-cell rs-total-cell--paid' },
    { content: formatAmount(totals.due), align: 'end', className: 'fw-semibold rs-total-cell rs-total-cell--due' },
    { content: formatAmount(totals.approved), align: 'end', className: 'fw-semibold' },
    { content: '—', className: 'text-muted' },
    ...(hasActions ? [{ content: null }] : []),
  ]
}

const DailySiteReportTable = ({
  title,
  data = [],
  columns = [],
  actions = [],
  loading = false,
  emptyText = 'No records found.',
  onRowClick,
}) => {
  const totals = data.reduce(
    (acc, item) => {
      acc.amount += Number(item?.amount || 0)
      acc.paid += Number(item?.paid || 0)
      acc.due += Number(item?.due || 0)
      acc.approved += Number(item?.approved_amount || 0)
      return acc
    },
    { amount: 0, paid: 0, due: 0, approved: 0 },
  )

  const footerCells = data.length ? buildTotalsFooter(columns, totals, 'Section Total', actions.length > 0) : null

  return (
    <div>
      {title && (
        <div className="rs-section-header">
          <IconifyIcon icon="solar:tag-horizontal-bold-duotone" className="text-primary fs-16" />
          <span>Requisition for {title}</span>
          <span className="badge bg-primary-subtle text-primary border border-primary-subtle ms-1">
            {data.length} item{data.length !== 1 ? 's' : ''}
          </span>
        </div>
      )}
      <BorderedTable
        columns={columns}
        data={data}
        actions={actions}
        loading={loading}
        emptyText={emptyText}
        footerCells={footerCells}
        className="rs-table"
        onRowClick={onRowClick}
      />
    </div>
  )
}

export default memo(DailySiteReportTable)
