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

  return {
 columns,
actions 
}
}
