'use client'

import { useMemo, useCallback } from 'react'

export const useDebitNoteLineItemsTableConfig = ({ canAuditView = false, onLineHistory } = {}) => {
  const formatAmount = useCallback((val) => {
    const num = Number(val || 0)
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    })
  }, [])

  const columns = useMemo(() => [
    {
      key: 'line_no',
      label: 'Line No',
      align: 'center',
      width: 80,
      render: (value) => (
        <div className="text-center font-monospace text-dark fs-12">
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'item_sku',
      label: 'Item SKU',
      width: 120,
      render: (value) => (
        <div className="text-start font-monospace text-dark fs-12">
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'item_name',
      label: 'Item Name',
      width: 200,
      render: (value) => (
        <div className="text-start text-wrap text-muted fw-semibold fs-12" style={{ whiteSpace: 'normal' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'quantity',
      label: 'Quantity',
      align: 'end',
      width: 120,
      render: (value) => (
        <div className="text-end font-monospace text-dark pe-2">
          {formatAmount(value)}
        </div>
      ),
    },
    {
      key: 'unit_cost',
      label: 'Unit Cost',
      align: 'end',
      width: 140,
      render: (value) => (
        <div className="text-end font-monospace text-dark pe-2">
          {formatAmount(value)}
        </div>
      ),
    },
    {
      key: 'gross_amount',
      label: 'Gross Amount',
      align: 'end',
      width: 140,
      render: (value) => (
        <div className="text-end font-monospace text-dark pe-2">
          {formatAmount(value)}
        </div>
      ),
    },
    {
      key: 'tax_amount',
      label: 'Tax Amount',
      align: 'end',
      width: 120,
      render: (value) => (
        <div className="text-end font-monospace text-dark pe-2">
          {formatAmount(value)}
        </div>
      ),
    },
    {
      key: 'line_total',
      label: 'Line Total',
      align: 'end',
      width: 140,
      render: (value) => (
        <div className="text-end font-monospace fw-semibold text-dark pe-2">
          {formatAmount(value)}
        </div>
      ),
    },
    {
      key: 'clearing_amount_base',
      label: 'Booked As',
      width: 230,
      render: (_, row) => {
        if (row.clearing_amount_base == null) {
          return <span className="text-muted fs-12">{'—'}</span>
        }
        const parts = [
          ['GR-IR (not yet billed)', row.clearing_amount_base],
          ['Supplier AP (billed, net)', row.ap_amount_base],
          ['Input VAT reclaimed', row.vat_amount_base],
          ['AIT released', row.ait_amount_base],
          ['Not refunded (loss)', row.variance_amount_base],
        ].filter(([, v]) => Number(v))
        const bills = (row.bill_credits || []).map((c) => c.bill_no).filter(Boolean)
        return (
          <div className="fs-12">
            {parts.map(([label, v]) => (
              <div key={label} className="d-flex justify-content-between gap-2">
                <span className="text-muted">{label}</span>
                <span className="font-monospace">{formatAmount(v)}</span>
              </div>
            ))}
            {bills.length > 0 && <div className="text-muted mt-1">Credited on {[...new Set(bills)].join(', ')}</div>}
          </div>
        )
      },
    },
  ], [formatAmount])

  const actions = useMemo(
    () => [
      {
        key: 'history',
        label: 'View Line History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visibleWhen: () => canAuditView,
        onClick: onLineHistory,
      },
    ],
    [canAuditView, onLineHistory]
  )

  return { columns, actions }
}
