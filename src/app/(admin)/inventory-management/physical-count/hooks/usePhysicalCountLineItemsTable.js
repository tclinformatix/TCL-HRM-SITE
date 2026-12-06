'use client';

import { useCallback, useMemo } from 'react';
import { formatNumber } from '@/utils/numberFormatter';

export const usePhysicalCountLineItemsTable = () => {
  const formatAmount = useCallback(
    (value) => formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 }),
    []
  );

  const columns = useMemo(
    () => [
      {
        key: 'line_no',
        label: 'Line No',
        align: 'center',
        width: 80,
        render: (val) => <span className="font-monospace text-muted">{val}</span>,
      },
      {
        key: 'item_name',
        label: 'Item Details',
        render: (_, line) => (
          <>
            <div className="fw-semibold text-dark fs-12">{line?.item_name || '—'}</div>
            <small className="text-muted font-monospace fs-10">{line?.item_sku || '—'}</small>
          </>
        ),
      },
      {
        key: 'system_quantity',
        label: 'System Qty',
        align: 'end',
        width: 120,
        render: (val) => (
          <span className="font-monospace text-dark">
            {val !== null && val !== undefined ? formatAmount(val) : '—'}
          </span>
        ),
      },
      {
        key: 'counted_quantity',
        label: 'Counted Qty',
        align: 'end',
        width: 120,
        render: (val) => <span className="font-monospace text-dark">{formatAmount(val)}</span>,
      },
      {
        key: 'variance',
        label: 'Variance',
        align: 'end',
        width: 120,
        render: (val) => {
          const varianceVal = Number(val || 0);
          let varianceClass = 'text-muted';
          let varianceSign = '';
          if (varianceVal < 0) {
            varianceClass = 'text-danger fw-semibold';
          } else if (varianceVal > 0) {
            varianceClass = 'text-success fw-semibold';
            varianceSign = '+';
          }
          return (
            <span className={`font-monospace ${varianceClass}`}>
              {val !== null && val !== undefined ? `${varianceSign}${formatAmount(val)}` : '—'}
            </span>
          );
        },
      },
      {
        key: 'remarks',
        label: 'Remarks',
        render: (val) => (
          <span
            className="text-muted text-wrap fs-12"
            style={{ wordBreak: 'break-word', whiteSpace: 'normal', minWidth: '150px' }}
          >
            {val || '—'}
          </span>
        ),
      },
    ],
    [formatAmount]
  );

  return { columns };
};

export default usePhysicalCountLineItemsTable;
