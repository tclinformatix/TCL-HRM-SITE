'use client'

import { useMemo, useCallback } from 'react'
import { Badge } from 'react-bootstrap'
import { formatNumber } from '@/utils/numberFormatter'
import CopyButton from '@/components/ui/CopyButton'

export const useStockBalanceTableConfig = () => {
  const formatAmount = useCallback((value) => {
    return formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
  }, [])

  const columns = useMemo(() => [
    {
      key: 'item_name',
      label: 'Item Details',
      render: (value, record) => (
        <div className="text-wrap text-dark" style={{ minWidth: '180px', whiteSpace: 'normal' }}>
          <div className="fw-semibold text-dark lh-sm">{value || '—'}</div>
          <div className="d-flex align-items-center gap-1 justify-content-between">
            <div className="text-muted font-monospace fs-12 mt-0.5">
              SKU: {record.item_sku || '—'} <span className="text-muted-light mx-1">|</span> {record.item_category || 'Uncategorized'}
            </div>
            {record.item_sku && (
              <CopyButton text={String(record.item_sku)} label="Item SKU" />
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'warehouse_name',
      label: 'Location Details',
      render: (value, record) => (
        <div className="text-wrap text-dark" style={{ minWidth: '160px', whiteSpace: 'normal' }}>
          <div className="fw-semibold lh-sm">{value || '—'}</div>
          <div className="text-muted fs-12 mt-0.5 d-flex align-items-center gap-1 justify-content-between">
            <div>
              Code: {record.warehouse_code || '—'} 
              {(record.bin_code || record.batch_number) && (
                <>
                  <span className="text-muted-light mx-1">|</span> 
                  {record.bin_code && `Bin: ${record.bin_code}`}
                  {record.bin_code && record.batch_number && ' / '}
                  {record.batch_number && `Batch: ${record.batch_number}`}
                </>
              )}
            </div>
            {record.warehouse_code && (
              <CopyButton text={String(record.warehouse_code)} label="Warehouse Code" />
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'stock_status',
      label: 'Status',
      align: 'center',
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
          <div className="text-center" style={{ minWidth: '90px' }}>
            <Badge bg={bgVariant} className="fw-semibold">
              {labelText}
            </Badge>
          </div>
        )
      },
    },
    {
      key: 'available_to_promise',
      label: 'Stock Quantities',
      align: 'end',
      render: (value, record) => (
        <div className="text-end" style={{ minWidth: '140px' }}>
          <div className="font-monospace text-primary fw-bold" title="Available to Promise (ATP)">
            ATP: {formatAmount(value)}
          </div>
          <div className="text-muted font-monospace fs-12 mt-0.5">
            On Hand: {formatAmount(record.quantity)} <span className="text-muted-light mx-1">|</span> Res: {formatAmount(record.reserved_quantity)}
          </div>
        </div>
      ),
    },
    {
      key: 'total_value',
      label: 'Valuation',
      align: 'end',
      render: (value, record) => (
        <div className="text-end" style={{ minWidth: '120px' }}>
          <div className="font-monospace text-dark fw-bold">
            {formatAmount(value)}
          </div>
          <div className="text-muted font-monospace fs-12 mt-0.5">
            Avg Cost: {formatAmount(record.average_unit_cost)}
          </div>
        </div>
      ),
    },
  ], [formatAmount])

  return { columns, actions: [], searchPlaceholder: 'Search by Item name, Item SKU' }
}
