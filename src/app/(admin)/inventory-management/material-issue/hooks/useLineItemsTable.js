'use client'

import { useMemo, useCallback } from 'react'
import { Badge } from 'react-bootstrap'
import { formatNumber } from '@/utils/numberFormatter'

export const useLineItemsTable = ({ canUpdate, onEdit, onDelete, isDraft }) => {
  const formatAmount = useCallback((value) => {
    return formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
  }, [])

  const columns = useMemo(() => {
    const cols = [
      {
        key: 'line_no',
        label: '#',
        align: 'center',
        width: 60,
        render: (value) => <span className="font-monospace">{value}</span>,
      },
      {
        key: 'item_name',
        label: 'Item Details',
        width: 250,
        render: (_, record) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '200px' }}>
            <span className="fw-semibold text-dark d-block">{record.item_name}</span>
            <small className="text-muted font-monospace">{record.item_sku}</small>
          </div>
        ),
      },
      {
        key: 'quantity',
        label: 'Base Qty',
        align: 'center',
        width: 120,
        render: (value, record) => (
          <span className="font-monospace">
            {formatAmount(value)} <small className="text-muted">{record.base_uom_symbol || ''}</small>
          </span>
        ),
      },
      {
        key: 'entered_quantity',
        label: 'Entered Qty',
        align: 'center',
        width: 120,
        render: (value, record) => (
          <span className="font-monospace">
            {value ? (
              <>
                {formatAmount(value)} <small className="text-muted">{record.entered_uom_symbol || ''}</small>
              </>
            ) : (
              '—'
            )}
          </span>
        ),
      },
      {
        key: 'bin_code',
        label: 'Bin',
        width: 120,
        render: (value) => <span className="fs-12 text-muted">{value || '—'}</span>,
      },
      {
        key: 'batch_number',
        label: 'Batch',
        width: 120,
        render: (value) => <span className="fs-12 text-muted font-monospace">{value || '—'}</span>,
      },
      {
        key: 'serial_numbers',
        label: 'Serials',
        width: 150,
        render: (value) => {
          if (!Array.isArray(value) || value.length === 0) return <span className="text-muted">—</span>
          return (
            <div className="text-wrap fs-12 text-muted" style={{ whiteSpace: 'normal', minWidth: '120px' }}>
              {value.join(', ')}
            </div>
          )
        },
      },
      {
        key: 'unit_cost',
        label: 'Unit Cost',
        align: 'end',
        width: 120,
        render: (value) => (
          <span className="font-monospace text-dark pe-2">
            {formatAmount(value)}
          </span>
        ),
      },
      {
        key: 'total_cost',
        label: 'Total Cost',
        align: 'end',
        width: 130,
        render: (value) => (
          <span className="font-monospace fw-semibold text-dark pe-2">
            {formatAmount(value)}
          </span>
        ),
      },
      {
        key: 'remarks',
        label: 'Remarks',
        width: 180,
        render: (value) => <span className="fs-12 text-wrap">{value || '—'}</span>,
      },
    ]

    return cols
  }, [formatAmount])

  const actions = useMemo(() => {
    if (!isDraft || !canUpdate) return []
    return [
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-warning',
        onClick: onEdit,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:close-circle-broken',
        variant: 'soft-danger',
        onClick: onDelete,
      },
    ]
  }, [isDraft, canUpdate, onEdit, onDelete])

  return { columns, actions }
}
