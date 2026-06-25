import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { formatAmount } from '@/utils/numberFormatter'

const STATUS_COLORS = {
  DRAFT: 'secondary',
  SUBMITTED: 'info',
  APPROVED: 'success',
  REJECTED: 'danger',
  RECEIVED: 'primary',
  RECIEVED: 'primary',
}

const fmtDate = (v) => (v ? new Date(v).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: '2-digit' }) : '—')

export const useItemRequisitionHistoryTableConfig = ({ onViewDetails }) => {
  const columns = useMemo(
    () => [
      {
        key: 'requisition_no',
        label: 'Requisition No.',
        underlineOnHover: true,
        width: '120px',
        render: (v) => <span className="fw-semibold">{v || '—'}</span>,
      },
      {
        key: 'project_name',
        label: 'Project',
        width: 130,
        render: (v, r) => (
          <span>
            <span className="fw-medium">{v || '—'}</span>
            {r.project_short_name && <span className="d-block text-muted small">{r.project_short_name}</span>}
          </span>
        ),
      },
      {
        key: 'boq_title',
        label: 'BOQ Item',
        width: '120px',
        render: (v) => v || '—',
      },
      {
        key: 'budget_title',
        label: 'Budgeting Item',
        width: '120px',
        render: (v) => v || '—',
      },
      {
        key: 'requisition_quantity',
        label: 'Quantity',
        align: 'end',
        width: '100px',
        render: (v, r) => {
          const qty = formatAmount(v ?? 0)
          const symbol = r.unit_symbol || r.unit_name || ''
          return (
            <span>
              {qty} {symbol && <small className="text-muted">({symbol})</small>}
            </span>
          )
        },
      },
      {
        key: 'unit_price',
        label: 'Unit Price',
        align: 'end',
        width: '90px',
        render: (v) => {
          return <span className="text-secondary font-monospace">{formatAmount(v)}</span>
        },
      },
      {
        key: 'line_total',
        label: 'Total',
        align: 'end',
        width: '100px',
        render: (v) => {
          return <span className="text-dark font-monospace">{formatAmount(v)}</span>
        },
      },
      {
        key: 'requisition_status',
        label: 'Status',
        width: '80px',
        render: (v) => <Badge bg={STATUS_COLORS[v] ?? 'secondary'}>{v || '—'}</Badge>,
      },
    ],
    [],
  )

  return { columns }
}
