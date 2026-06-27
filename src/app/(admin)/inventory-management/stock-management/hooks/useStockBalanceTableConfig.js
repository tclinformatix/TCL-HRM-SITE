'use client'

import { useMemo, useCallback } from 'react'
import { Badge } from 'react-bootstrap'
import { formatNumber } from '@/utils/numberFormatter'

export const useStockBalanceTableConfig = () => {
  const formatAmount = useCallback((value) => {
    return formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
  }, [])

  const columns = useMemo(() => [
    {
      key: 'item_sku',
      label: 'SKU',
      width: 120,
      render: (value) => (
        <div className="font-monospace text-dark fw-semibold" style={{ minWidth: '100px' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'item_name',
      label: 'Item Name',
      width: 200,
      render: (value) => (
        <div className="text-wrap text-dark fw-semibold" style={{ minWidth: '180px', whiteSpace: 'normal' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'item_category',
      label: 'Category',
      width: 140,
      render: (value) => (
        <div className="text-dark" style={{ minWidth: '120px' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'warehouse_name',
      label: 'Warehouse',
      width: 180,
      render: (value, record) => (
        <div className="text-wrap text-dark" style={{ minWidth: '160px', whiteSpace: 'normal' }}>
          {value ? `${value} (${record.warehouse_code || '—'})` : '—'}
        </div>
      ),
    },
    {
      key: 'bin_code',
      label: 'Bin',
      width: 130,
      render: (value) => (
        <div className="font-monospace text-muted" style={{ minWidth: '110px' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'batch_number',
      label: 'Batch',
      width: 110,
      render: (value) => (
        <div className="font-monospace text-muted" style={{ minWidth: '90px' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'stock_status',
      label: 'Status',
      align: 'center',
      width: 130,
      render: (value) => {
        let bgVariant = 'secondary'
        let labelText = value || '—'

        if (value === 'AVAILABLE') {
          bgVariant = 'success'
          labelText = 'Available'
        } else if (value === 'QUARANTINE') {
          bgVariant = 'warning'
          labelText = 'Quarantine'
        } else if (value === 'REJECTED') {
          bgVariant = 'danger'
          labelText = 'Rejected'
        }

        return (
          <div className="text-center" style={{ minWidth: '110px' }}>
            <Badge bg={bgVariant} className="fw-semibold">
              {labelText}
            </Badge>
          </div>
        )
      },
    },
    {
      key: 'quantity',
      label: 'Qty',
      align: 'end',
      width: 120,
      render: (value) => (
        <div className="text-end font-monospace text-dark fw-semibold" style={{ minWidth: '100px' }}>
          {formatAmount(value)}
        </div>
      ),
    },
    {
      key: 'reserved_quantity',
      label: 'Reserved',
      align: 'end',
      width: 120,
      render: (value) => (
        <div className="text-end font-monospace text-muted" style={{ minWidth: '100px' }}>
          {formatAmount(value)}
        </div>
      ),
    },
    {
      key: 'available_to_promise',
      label: 'ATP',
      align: 'end',
      width: 120,
      render: (value) => (
        <div className="text-end font-monospace text-primary fw-semibold" style={{ minWidth: '100px' }}>
          {formatAmount(value)}
        </div>
      ),
    },
    {
      key: 'average_unit_cost',
      label: 'Avg Unit Cost',
      align: 'end',
      width: 130,
      render: (value) => (
        <div className="text-end font-monospace text-muted" style={{ minWidth: '110px' }}>
          {formatAmount(value)}
        </div>
      ),
    },
    {
      key: 'total_value',
      label: 'Total Value',
      align: 'end',
      width: 140,
      render: (value) => (
        <div className="text-end font-monospace text-dark fw-semibold" style={{ minWidth: '120px' }}>
          {formatAmount(value)}
        </div>
      ),
    },
  ], [formatAmount])

  return { columns, actions: [], searchPlaceholder: '' }
}
