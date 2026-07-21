import { useMemo } from 'react'
import { formatAmount } from '@/utils/numberFormatter'
import StatusBadge from '@/components/ui/StatusBadge'

const getHistoryStatusVariant = (value) => {
  const status = String(value ?? '').toLowerCase()
  if (status === 'approved') return 'success'
  if (status === 'submitted' || status === 'submit') return 'primary'
  if (status === 'draft') return 'secondary'
  return undefined
}

// showBudgetColumns=false drops the Project Work / BOQ Item / Budgeting Item columns
// for items that are never budgeted (general-only), where they'd all be "—".
export const useItemRequisitionHistoryTableConfig = (showBudgetColumns = true) => {
  const columns = useMemo(
    () => [
      {
        key: 'requisition_no',
        label: 'Requisition No.',
        underlineOnHover: true,
        width: '130px',
        render: (v) => <span className="fw-semibold">{v || '—'}</span>,
      },
      ...(showBudgetColumns
        ? [
            {
              key: 'project_work_id',
              label: 'Project Work',
              width: '150px',
              render: (v, r) => (
                <span>
                  <span className="fw-medium">{r.project_work_name || v || '—'}</span>
                  {r.project_work_name && v && <span className="d-block text-muted small">{v}</span>}
                </span>
              ),
            },
            {
              key: 'boq_title',
              label: 'BOQ Item',
              width: '150px',
              whiteSpace: 'normal',
              render: (v) => v || '—',
            },
            {
              key: 'budget_title',
              label: 'Budgeting Item',
              width: '150px',
              whiteSpace: 'normal',
              render: (v) => v || '—',
            },
          ]
        : []),
      {
        key: 'requisition_quantity',
        label: 'Quantity',
        align: 'end',
        width: '110px',
        render: (v, r) => {
          const qty = formatAmount(v ?? 0)
          const symbol = r.unit_symbol || r.unit_name || ''
          return (
            <span className="fw-semibold">
              {qty} {symbol && <small className="text-muted fw-normal">({symbol})</small>}
            </span>
          )
        },
      },
      {
        key: 'unit_price',
        label: 'Unit Price',
        align: 'end',
        width: '100px',
        render: (v) => <span className="text-secondary font-monospace">{formatAmount(v)}</span>,
      },
      {
        key: 'line_total',
        label: 'Total',
        align: 'end',
        width: '110px',
        render: (v) => <span className="text-dark fw-semibold font-monospace">{formatAmount(v)}</span>,
      },
      {
        key: 'requisition_status',
        label: 'Status',
        width: '110px',
        align: 'center',
        render: (v, r) => (
          <StatusBadge
            value={r.requisition_status_code || v}
            status_display={v || r.requisition_status_display}
            variant={getHistoryStatusVariant(r.requisition_status_code || v)}
          />
        ),
      },
    ],
    [showBudgetColumns],
  )

  return { columns }
}
