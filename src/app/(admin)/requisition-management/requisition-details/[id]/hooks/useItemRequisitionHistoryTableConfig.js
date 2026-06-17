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

const fmtDate = (v) =>
  v
    ? new Date(v).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: '2-digit' })
    : '—'

export const useItemRequisitionHistoryTableConfig = ({ onViewDetails }) => {
  const columns = useMemo(
    () => [
      {
        key: 'requisition_no',
        label: 'Requisition No.',
        underlineOnHover: true,
        width: '150px',
        render: (v) => <span className="fw-semibold">{v || '—'}</span>,
      },
      {
        key: 'project_name',
        label: 'Project',
        width: '150px',
        render: (v, r) => (
          <span>
            <span className="fw-medium">{v || '—'}</span>
            {r.project_short_name && (
              <span className="d-block text-muted small">{r.project_short_name}</span>
            )}
          </span>
        ),
      },
      {
        key: 'boq_title',
        label: 'Bill Of Quotient Item',
        width: '150px',
        render: (v) => v || '—',
      },
      {
        key: 'budget_title',
        label: 'Budget Item',
        width: '150px',
        render: (v) => v || '—',
      },
      {
        key: 'created_at',
        label: 'Created On',
        width: '100px',
        render: (v) => <small className="text-muted">{fmtDate(v)}</small>,
      },
      {
        key: 'requisition_quantity',
        label: 'Quantity',
        align: 'end',
        width: '110px',
        render: (v, r) => {
          const qty = v ?? 0
          const symbol = r.unit_symbol || r.unit_name || ''
          return (
            <span>
              {qty} {symbol && <small className="text-muted">({symbol})</small>}
            </span>
          )
        },
      },
      {
        key: 'line_item_count',
        label: 'Items',
        align: 'center',
        width: '70px',
        render: (v) => (
          <Badge bg="light" text="dark" className="border">
            {v ?? 0}
          </Badge>
        ),
      },
      {
        key: 'line_total',
        label: 'Line Total',
        align: 'end',
        width: '110px',
        render: (v) => {
          return (
            <span className="text-dark font-monospace">
              {formatAmount(v)}
            </span>
          )
        },
      },
      {
        key: 'requisition_status',
        label: 'Status',
        width: '90px',
        render: (v) => <Badge bg={STATUS_COLORS[v] ?? 'secondary'}>{v || '—'}</Badge>,
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'view_details',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        onClick: (r) => onViewDetails?.(r),
      },
    ],
    [onViewDetails]
  )

  return { columns, actions }
}
