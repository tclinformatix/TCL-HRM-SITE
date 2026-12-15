'use client';

import { useCallback, useMemo } from 'react';
import {
  AppBadge,
  StatusBadge,
  defineColumn,
  formatNumber,
  makeStatusColumn,
} from '@/core';

const getMovementBadgeVariant = (movementType) => {
  if (
    movementType === 'PURCHASE_RECEIPT' ||
    movementType === 'INTERNAL_TRANSFER_IN' ||
    movementType === 'ADJUSTMENT_IN' ||
    movementType === 'QC_RELEASE_IN'
  ) {
    return 'success';
  }
  if (
    movementType === 'SALES_ISSUE' ||
    movementType === 'INTERNAL_TRANSFER_OUT' ||
    movementType === 'MATERIAL_ISSUE_OUT' ||
    movementType === 'ADJUSTMENT_OUT'
  ) {
    return 'warning';
  }
  if (movementType === 'OPENING_STOCK') return 'primary';
  if (
    movementType === 'REVERSAL_RECEIPT' ||
    movementType === 'QC_REJECT_OUT' ||
    movementType === 'QC_SCRAP_OUT'
  ) {
    return 'danger';
  }
  if (movementType === 'QC_RECEIPT_QUARANTINE' || movementType === 'QC_RELEASE_OUT') {
    return 'info';
  }
  return 'secondary';
};

export const useStockLedgerTableConfig = () => {
  const formatAmount = useCallback(
    (value) => formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 }),
    []
  );

  const columns = useMemo(
    () => [
      defineColumn({
        key: 'date',
        label: 'Date & Movement',
        render: (value, record) => {
          const displayLabel = record?.movement_type_display || record?.movement_type || '—';
          const bgVariant = getMovementBadgeVariant(record?.movement_type);

          return (
            <div style={{ minWidth: '150px' }}>
              <div className="font-monospace fw-semibold fs-12">
                {value ? new Date(value).toLocaleDateString('en-GB') : '—'}
              </div>
              <div className="mt-1">
                <StatusBadge
                  value={record?.movement_type}
                  status_display={displayLabel}
                  variant={bgVariant}
                  style={{ maxWidth: '160px', whiteSpace: 'normal' }}
                />
              </div>
            </div>
          );
        },
      }),
      defineColumn({
        key: 'item_name',
        label: 'Item & Location',
        render: (value, record) => (
          <div className="text-wrap" style={{ minWidth: '180px', whiteSpace: 'normal' }}>
            <div className="fw-semibold lh-sm">{value || '—'}</div>
            <div className="text-muted font-monospace fs-11 mt-0.5">
              SKU: {record?.item_sku || '—'}
            </div>
            <div className="text-muted fs-11 mt-0.5">Whse: {record?.warehouse_name || '—'}</div>
          </div>
        ),
      }),
      makeStatusColumn({
        key: 'stock_status',
        label: 'Status & Reversal',
        align: 'center',
      }),
      defineColumn({
        key: 'quantity_in',
        label: 'Qty Transacted',
        align: 'end',
        render: (value, record) => {
          const qtyIn = Number(record?.quantity_in || 0);
          const qtyOut = Number(record?.quantity_out || 0);
          const isQtyIn = qtyIn > 0;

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
                Cost: {formatAmount(record?.unit_cost)}
              </div>
            </div>
          );
        },
      }),
      defineColumn({
        key: 'running_quantity',
        label: 'Running Balances',
        align: 'end',
        render: (value, record) => (
          <div className="text-end" style={{ minWidth: '120px' }}>
            <div className="font-monospace fw-bold fs-13">Qty: {formatAmount(value)}</div>
            <div className="text-muted font-monospace fs-11 mt-0.5">
              Val: {formatAmount(record?.running_value)}
            </div>
          </div>
        ),
      }),
      defineColumn({
        key: 'source',
        label: 'Source Reference',
        render: (value, record) => {
          const hasGrn = Boolean(record?.grn_no);
          const hasJournal = Boolean(record?.journal_doc_no);

          return (
            <div
              className="text-wrap font-monospace"
              style={{ minWidth: '140px', whiteSpace: 'normal' }}
            >
              {hasGrn && (
                <div className="d-flex align-items-center gap-1 mb-1">
                  <AppBadge variant="soft-primary" size="sm">
                    GRN: {record.grn_no}
                  </AppBadge>
                </div>
              )}
              {hasJournal && (
                <div className="d-flex align-items-center gap-1">
                  <AppBadge variant="soft-info" size="sm">
                    JV: {record.journal_doc_no}
                  </AppBadge>
                </div>
              )}
              {!hasGrn && !hasJournal && <span className="text-muted">—</span>}
            </div>
          );
        },
      }),
    ],
    [formatAmount]
  );

  return { columns };
};

export default useStockLedgerTableConfig;
