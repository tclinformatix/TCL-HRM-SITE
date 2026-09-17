'use client'

import { useMemo, useCallback } from 'react'
import { Badge } from 'react-bootstrap'
import { formatNumber } from '@/utils/numberFormatter'
import StatusBadge from '@/components/ui/StatusBadge'

export const useStockLedgerTableConfig = () => {
  const formatAmount = useCallback((value) => {
    return formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
  }, [])

  const columns = useMemo(() => [
    {
      key: 'date',
      label: 'Date & Movement',
      render: (value, record) => {
        let bgVariant = 'secondary'
        const displayLabel = record.movement_type_display || record.movement_type || '—'

        if (
          record.movement_type === 'PURCHASE_RECEIPT' ||
          record.movement_type === 'INTERNAL_TRANSFER_IN' ||
          record.movement_type === 'ADJUSTMENT_IN' ||
          record.movement_type === 'QC_RELEASE_IN'
        ) {
          bgVariant = 'success'
        } else if (
          record.movement_type === 'SALES_ISSUE' ||
          record.movement_type === 'INTERNAL_TRANSFER_OUT' ||
          record.movement_type === 'MATERIAL_ISSUE_OUT' ||
          record.movement_type === 'ADJUSTMENT_OUT'
        ) {
          bgVariant = 'warning'
        } else if (record.movement_type === 'OPENING_STOCK') {
          bgVariant = 'primary'
        } else if (
          record.movement_type === 'REVERSAL_RECEIPT' ||
          record.movement_type === 'QC_REJECT_OUT' ||
          record.movement_type === 'QC_SCRAP_OUT'
        ) {
          bgVariant = 'danger'
        } else if (record.movement_type === 'QC_RECEIPT_QUARANTINE' || record.movement_type === 'QC_RELEASE_OUT') {
          bgVariant = 'info'
        }

        return (
          <div style={{ minWidth: '150px' }}>
            <div className="font-monospace fw-semibold fs-12">
              {value ? new Date(value).toLocaleDateString('en-GB') : '—'}
            </div>
            <div className="mt-1">
              <StatusBadge
                value={record.movement_type}
                status_display={displayLabel}
                variant={bgVariant}
                style={{ maxWidth: '160px', whiteSpace: 'normal' }}
              />
            </div>
          </div>
        )
      },
    },
    {
      key: 'item_name',
      label: 'Item & Location',
      render: (value, record) => (
        <div className="text-wrap" style={{ minWidth: '180px', whiteSpace: 'normal' }}>
          <div className="fw-semibold lh-sm">{value || '—'}</div>
          <div className="text-muted font-monospace fs-11 mt-0.5">
            SKU: {record.item_sku || '—'}
          </div>
          <div className="text-muted fs-11 mt-0.5">
            Whse: {record.warehouse_name || '—'}
          </div>
        </div>
      ),
    },
    {
      key: 'stock_status',
      label: 'Status & Reversal',
      align: 'center',
    },
    {
      key: 'quantity_in',
      label: 'Qty Transacted',
      align: 'end',
      render: (value, record) => {
        const qtyIn = Number(record.quantity_in || 0)
        const qtyOut = Number(record.quantity_out || 0)
        const isQtyIn = qtyIn > 0

        return (
          <div className="text-end" style={{ minWidth: '110px' }}>
            {isQtyIn ? (
              <div className="font-monospace text-success fw-bold fs-13">
                +{formatAmount(qtyIn)}
              </div>
            ) : (
              <div className="font-monospace text-danger fw-bold fs-13">
                -{formatAmount(qtyOut)}
              </div>
            )}
            <div className="text-muted font-monospace fs-11 mt-0.5">
              Cost: {formatAmount(record.unit_cost)}
            </div>
          </div>
        )
      },
    },
    {
      key: 'running_quantity',
      label: 'Running Balances',
      align: 'end',
      render: (value, record) => (
        <div className="text-end" style={{ minWidth: '120px' }}>
          <div className="font-monospace fw-bold fs-13">
            Qty: {formatAmount(value)}
          </div>
          <div className="text-muted font-monospace fs-11 mt-0.5">
            Val: {formatAmount(record.running_value)}
          </div>
        </div>
      ),
    },
    {
      key: 'source',
      label: 'Source Reference',
      render: (value, record) => {
        const hasGrn = !!record.grn_no
        const hasJournal = !!record.journal_doc_no

        return (
          <div className="text-wrap font-monospace" style={{ minWidth: '140px', whiteSpace: 'normal' }}>
            {hasGrn && (
              <div className="d-flex align-items-center gap-1 mb-1">
                <Badge bg={false} className="badge-soft-primary border border-primary border-opacity-25 text-primary fs-11">
                  GRN: {record.grn_no}
                </Badge>
              </div>
            )}
            {hasJournal && (
              <div className="d-flex align-items-center gap-1">
                <Badge bg={false} className="badge-soft-info border border-info border-opacity-25 text-info fs-11">
                  JV: {record.journal_doc_no}
                </Badge>
              </div>
            )}
            {!hasGrn && !hasJournal && <span className="text-muted">—</span>}
          </div>
        )
      },
    },
  ], [formatAmount])

  return { columns, actions: [], searchPlaceholder: 'Search by Item name, Item SKU' }
}
