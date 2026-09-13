'use client'

import { memo } from 'react'
import BorderedTable from './BorderedTable'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const DailySiteReportTable = ({
  title,
  data = [],
  columns = [],
  actions = [],
  loading = false,
  emptyText = 'No records found.',
  onRowClick,
}) => {
  const formatAmount = (amount) => {
    return new Intl.NumberFormat('en-BD', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount || 0)
  }

  const getLineAmount = (item) => {
    const amount = item?.amount ?? item?.requisition_amount ?? item?.req_amount ?? item?.line_amount ?? item?.total_amount
    return Number(amount || 0)
  }

  const totals = data.reduce(
    (acc, item) => {
      acc.amount += getLineAmount(item)
      acc.paid += Number(item?.paid || 0)
      acc.due += Number(item?.due || 0)
      acc.approved += Number(item?.approved_amount || 0)
      return acc
    },
    { amount: 0, paid: 0, due: 0, approved: 0 },
  )

  const footerCells = data.length
    ? [
        { content: 'Section Total', colSpan: 3, className: 'fw-semibold text-uppercase text-muted' },
        { content: formatAmount(totals.amount), align: 'end', className: 'fw-semibold rs-total-cell rs-total-cell--req' },
        { content: formatAmount(totals.paid), align: 'end', className: 'fw-semibold rs-total-cell rs-total-cell--paid' },
        { content: formatAmount(totals.due), align: 'end', className: 'fw-semibold rs-total-cell rs-total-cell--due' },
        { content: formatAmount(totals.approved), align: 'end', className: 'fw-semibold' },
        { content: '—', className: 'text-muted' },
        ...(actions.length ? [{ content: null }] : []),
      ]
    : null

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
