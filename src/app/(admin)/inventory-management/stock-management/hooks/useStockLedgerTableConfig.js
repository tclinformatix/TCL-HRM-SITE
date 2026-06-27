'use client'

import { useMemo, useCallback } from 'react'
import { Badge } from 'react-bootstrap'
import { formatNumber } from '@/utils/numberFormatter'

export const useStockLedgerTableConfig = () => {
  const formatAmount = useCallback((value) => {
    return formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
  }, [])

  const columns = useMemo(() => [
    {
      key: 'date',
      label: 'Date',
      align: 'center',
      width: 120,
      render: (value) => (
        <div className="text-center text-dark font-monospace" style={{ minWidth: '100px' }}>
          {value ? new Date(value).toLocaleDateString('en-GB') : '—'}
        </div>
      ),
    },
    {
      key: 'movement_type',
      label: 'Movement Type',
      width: 200,
      render: (value, record) => {
        let bgVariant = 'light text-dark border'
        const displayLabel = record.movement_type_display || value || '—'

        if (
          value === 'PURCHASE_RECEIPT' ||
          value === 'INTERNAL_TRANSFER_IN' ||
          value === 'ADJUSTMENT_IN' ||
          value === 'QC_RELEASE_IN'
        ) {
          bgVariant = 'success'
        } else if (
          value === 'SALES_ISSUE' ||
          value === 'INTERNAL_TRANSFER_OUT' ||
          value === 'MATERIAL_ISSUE_OUT' ||
          value === 'ADJUSTMENT_OUT'
        ) {
          bgVariant = 'warning'
        } else if (value === 'OPENING_STOCK') {
          bgVariant = 'primary'
        } else if (
          value === 'REVERSAL_RECEIPT' ||
          value === 'QC_REJECT_OUT' ||
          value === 'QC_SCRAP_OUT'
        ) {
          bgVariant = 'danger'
        } else if (value === 'QC_RECEIPT_QUARANTINE' || value === 'QC_RELEASE_OUT') {
          bgVariant = 'info text-white'
        }

        return (
          <Badge bg={bgVariant} className="fw-semibold text-wrap" style={{ minWidth: '160px' }}>
            {displayLabel}
          </Badge>
        )
      },
    },
    {
      key: 'item_sku',
      label: 'Item',
      width: 200,
      render: (value, record) => (
        <div className="text-wrap text-dark" style={{ minWidth: '180px', whiteSpace: 'normal' }}>
          <span className="fw-semibold">{record.item_name || '—'}</span>
          <br />
          <span className="text-muted font-monospace fs-12">{value || '—'}</span>
        </div>
      ),
    },
    {
      key: 'warehouse_name',
      label: 'Warehouse',
      width: 160,
      render: (value) => (
        <div className="text-wrap text-dark" style={{ minWidth: '140px', whiteSpace: 'normal' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'stock_status',
      label: 'Status',
      align: 'center',
      width: 120,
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
          <Badge bg={bgVariant} className="fw-semibold">
            {labelText}
          </Badge>
        )
      },
    },
    {
      key: 'quantity_in',
      label: 'Qty In',
      align: 'end',
      width: 110,
      render: (value) => (
        <div className="text-end font-monospace text-success fw-semibold" style={{ minWidth: '90px' }}>
          {Number(value) > 0 ? `+${formatAmount(value)}` : '0.000'}
        </div>
      ),
    },
    {
      key: 'quantity_out',
      label: 'Qty Out',
      align: 'end',
      width: 110,
      render: (value) => (
        <div className="text-end font-monospace text-danger fw-semibold" style={{ minWidth: '90px' }}>
          {Number(value) > 0 ? `-${formatAmount(value)}` : '0.000'}
        </div>
      ),
    },
    {
      key: 'unit_cost',
      label: 'Unit Cost',
      align: 'end',
      width: 110,
      render: (value) => (
        <div className="text-end font-monospace text-muted" style={{ minWidth: '90px' }}>
          {formatAmount(value)}
        </div>
      ),
    },
    {
      key: 'running_quantity',
      label: 'Running Qty',
      align: 'end',
      width: 120,
      render: (value) => (
        <div className="text-end font-monospace text-dark fw-semibold" style={{ minWidth: '100px' }}>
          {formatAmount(value)}
        </div>
      ),
    },
    {
      key: 'running_value',
      label: 'Running Value',
      align: 'end',
      width: 130,
      render: (value) => (
        <div className="text-end font-monospace text-dark fw-semibold" style={{ minWidth: '110px' }}>
          {formatAmount(value)}
        </div>
      ),
    },
    {
      key: 'source',
      label: 'Source Reference',
      width: 200,
      render: (value, record) => {
        const hasGrn = !!record.grn_no
        const hasJournal = !!record.journal_doc_no

        return (
          <div className="text-wrap" style={{ minWidth: '180px', whiteSpace: 'normal' }}>
            {hasGrn && (
              <div className="d-flex align-items-center gap-1 mb-1">
                <Badge bg="soft-primary" className="text-primary font-monospace fs-11">
                  GRN: {record.grn_no}
                </Badge>
              </div>
            )}
            {hasJournal && (
              <div className="d-flex align-items-center gap-1">
                <Badge bg="soft-info" className="text-info font-monospace fs-11">
                  JV: {record.journal_doc_no}
                </Badge>
              </div>
            )}
            {!hasGrn && !hasJournal && <span className="text-muted">—</span>}
          </div>
        )
      },
    },
    {
      key: 'is_reversal',
      label: 'Reversal',
      align: 'center',
      width: 100,
      render: (value) => (
        <Badge bg={value ? 'danger' : 'secondary'} className="fw-semibold">
          {value ? 'Yes' : 'No'}
        </Badge>
      ),
    },
  ], [formatAmount])

  return { columns, actions: [], searchPlaceholder: '' }
}
